import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, Package, BookOpen, ShoppingCart, TrendingUp, DollarSign } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const API_BASE_URL = 'http://localhost:8080/api'

interface Stats {
  user_count: number
  today_user_count: number
  product_count: number
  course_count: number
  order_count: number
  order_total_amount: number
  today_order_count: number
  today_order_amount: number
}

const mockChartData = [
  { name: '周一', orders: 12, amount: 1200 },
  { name: '周二', orders: 19, amount: 2300 },
  { name: '周三', orders: 15, amount: 1800 },
  { name: '周四', orders: 25, amount: 3200 },
  { name: '周五', orders: 32, amount: 4100 },
  { name: '周六', orders: 28, amount: 3500 },
  { name: '周日', orders: 35, amount: 4800 },
]

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/dashboard`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      const data = await response.json()
      if (data.code === 200) {
        setStats(data.data)
      }
    } catch (error) {
      console.error('获取统计数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    { 
      title: '总用户数', 
      value: stats?.user_count || 0, 
      change: `+${stats?.today_user_count || 0} 今日新增`,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    { 
      title: '商品数量', 
      value: stats?.product_count || 0, 
      change: '在售商品',
      icon: Package,
      color: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    { 
      title: '课程数量', 
      value: stats?.course_count || 0, 
      change: '已发布课程',
      icon: BookOpen,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    },
    { 
      title: '订单总数', 
      value: stats?.order_count || 0, 
      change: `¥${(stats?.order_total_amount || 0).toFixed(2)} 总金额`,
      icon: ShoppingCart,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50'
    },
    { 
      title: '今日订单', 
      value: stats?.today_order_count || 0, 
      change: `¥${(stats?.today_order_amount || 0).toFixed(2)} 今日收入`,
      icon: TrendingUp,
      color: 'text-red-600',
      bgColor: 'bg-red-50'
    },
    { 
      title: '总收入', 
      value: `¥${(stats?.order_total_amount || 0).toFixed(0)}`, 
      change: '累计收入',
      icon: DollarSign,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50'
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">仪表盘</h1>
        <p className="text-gray-500 mt-1">欢迎回来，以下是今日数据概览</p>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((card, index) => {
          const Icon = card.icon
          return (
            <Card key={index}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">{card.title}</p>
                    <p className="text-2xl font-bold mt-2">{card.value}</p>
                    <p className="text-xs text-gray-400 mt-1">{card.change}</p>
                  </div>
                  <div className={`w-12 h-12 ${card.bgColor} rounded-lg flex items-center justify-center`}>
                    <Icon className={`w-6 h-6 ${card.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* 图表 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>订单趋势</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={mockChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="orders" stroke="#22c55e" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>收入趋势</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={mockChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
