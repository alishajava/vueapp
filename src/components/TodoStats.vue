<template>
  <a-card class="todo-stats" title="할 일 통계" size="small">
    <a-skeleton v-if="loading" active :title="false" :paragraph="{ rows: 8 }" />
    <a-alert v-else-if="error" type="error" :message="describeError(error)" show-icon />
    <p v-else-if="todos.length === 0" class="empty">할 일을 추가하면 여기에 통계가 보여요.</p>

    <div v-else class="charts">
      <div class="chart-box chart-box-doughnut">
        <h3>완료 현황 <span class="detail">{{ doneText }}</span></h3>
        <div class="chart-canvas">
          <Doughnut :data="statusChartData" :options="doughnutOptions" :aria-label="`완료 현황: ${doneText}`" />
        </div>
      </div>
      <div class="chart-box">
        <h3>날짜별 등록 개수</h3>
        <div class="chart-canvas">
          <Bar :data="dailyChartData" :options="barOptions" aria-label="날짜별 등록 개수 막대그래프" />
        </div>
      </div>
      <div class="chart-box">
        <h3>날짜별 완료/미완료 현황 (피벗)</h3>
        <div class="chart-canvas">
          <Bar :data="pivotChartData" :options="pivotOptions" aria-label="날짜별 완료와 미완료 누적 막대그래프" />
        </div>
      </div>
    </div>
  </a-card>
</template>

<script>
import { Doughnut, Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
} from 'chart.js'
import { useMyTodos } from '../live'
import { localDateString, shortDate } from '../utils/due'
import { describeError } from '../utils/errors'

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

export default {
  name: 'TodoStats',
  components: { Doughnut, Bar },
  setup() {
    const { data: todos, loading, error } = useMyTodos()
    return { describeError, todos, loading, error }
  },
  data() {
    const legend = { align: 'end', labels: { boxWidth: 12, boxHeight: 12, padding: 8 } }
    const scales = (stacked) => ({
      // Short dates below the bars; the tooltip still shows the full one.
      x: { stacked, ticks: { maxRotation: 0, callback(value) { return shortDate(this.getLabelForValue(value)) } } },
      y: { stacked, beginAtZero: true, ticks: { precision: 0, maxTicksLimit: 6 } }
    })
    const fill = { responsive: true, maintainAspectRatio: false }
    return {
      doughnutOptions: { ...fill, plugins: { legend: { position: 'right', labels: legend.labels } } },
      barOptions: { ...fill, scales: scales(false), plugins: { legend: { display: false } } },
      pivotOptions: { ...fill, scales: scales(true), plugins: { legend } }
    }
  },
  computed: {
    doneCount() {
      return this.todos.filter(todo => todo.done).length
    },
    doneText() {
      const total = this.todos.length
      return `${total}개 중 ${this.doneCount}개 완료 (${Math.round((this.doneCount / total) * 100)}%)`
    },
    statusChartData() {
      return {
        labels: ['완료', '미완료'],
        datasets: [{
          data: [this.doneCount, this.todos.length - this.doneCount],
          backgroundColor: ['#42b983', '#e0e0e0']
        }]
      }
    },
    dailyChartData() {
      const counts = {}
      this.todos.forEach(todo => {
        if (!todo.createdAt) return
        const day = localDateString(todo.createdAt)
        counts[day] = (counts[day] || 0) + 1
      })
      const labels = Object.keys(counts).sort()
      return {
        labels,
        datasets: [{
          label: '등록 개수',
          data: labels.map(day => counts[day]),
          backgroundColor: '#42b983'
        }]
      }
    },
    pivotChartData() {
      // 행: 날짜, 열: 완료/미완료, 값: 개수 -- 피벗 테이블을 누적 막대 차트로 표현
      const doneCounts = {}
      const remainingCounts = {}
      this.todos.forEach(todo => {
        if (!todo.createdAt) return
        const day = localDateString(todo.createdAt)
        const bucket = todo.done ? doneCounts : remainingCounts
        bucket[day] = (bucket[day] || 0) + 1
      })
      const labels = [...new Set([...Object.keys(doneCounts), ...Object.keys(remainingCounts)])].sort()
      return {
        labels,
        datasets: [
          { label: '완료', data: labels.map(day => doneCounts[day] || 0), backgroundColor: '#42b983' },
          { label: '미완료', data: labels.map(day => remainingCounts[day] || 0), backgroundColor: '#e0e0e0' }
        ]
      }
    }
  }
}
</script>

<style scoped>
.todo-stats {
  margin-top: 16px;
}

.empty {
  margin: 0;
  padding: 6px 0;
  color: var(--muted);
}

.charts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
}

.chart-box {
  flex: 1;
  min-width: min(300px, 100%);
}

.chart-box-doughnut {
  flex: 0 0 100%;
}

.chart-box-doughnut .chart-canvas {
  max-width: 320px;
  margin: 0 auto;
}

.chart-box h3 {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 500;
}

.detail {
  margin-left: 4px;
  font-size: 13px;
  font-weight: 400;
  color: var(--muted);
}

.chart-canvas {
  position: relative;
  height: 180px;
}

/* On a computer everything on the home page has to be visible without scrolling,
   so the two rows of charts share whatever height the rest of the page leaves. */
@media (min-width: 992px) {
  .chart-canvas {
    height: clamp(100px, calc((100vh - 440px) / 2), 200px);
  }
}
</style>
