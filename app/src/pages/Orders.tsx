import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Search, Eye } from 'lucide-react'
import { toast } from 'sonner'

const API_BASE_URL = 'http://localhost:8080/api'

interface Order {
  id: number
  order_no: string
  user_id: number
  type: number
  status: number
  total_amount: number
  pay_amount: number
  pay_type: number
  pay_time: string
  remark: string
  created_at: string
  items: OrderItem[]
}

interface OrderItem {
  id: number
  product_name: string
  product_image: string
  price: number
  quantity: number
  total_price: number
}

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/orders?page=1&page_size=100`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.code === 200) {
        setOrders(data.data.list)
      }
    } catch (error) {
      toast.error('获取订单列表失败')
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: number) => {
    switch (status) {
      case 0: return <Badge className="bg-yellow-100 text-yellow-700">待支付</Badge>
      case 1: return <Badge className="bg-green-100 text-green-700">已支付</Badge>
      case 2: return <Badge className="bg-blue-100 text-blue-700">已发货</Badge>
      case 3: return <Badge className="bg-gray-100 text-gray-700">已完成</Badge>
      case 4: return <Badge className="bg-red-100 text-red-700">已取消</Badge>
      default: return <Badge>未知</Badge>
    }
  }

  const getTypeLabel = (type: number) => {
    return type === 1 ? '商品' : '课程'
  }

  const viewDetail = (order: Order) => {
    setSelectedOrder(order)
    setIsDetailOpen(true)
  }

  const filteredOrders = orders.filter(o => 
    o.order_no.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">订单管理</h1>
        <p className="text-gray-500 mt-1">查看和管理所有订单</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="搜索订单号..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>订单号</TableHead>
              <TableHead>类型</TableHead>
              <TableHead>金额</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>下单时间</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredOrders.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-medium">{order.order_no}</TableCell>
                <TableCell>{getTypeLabel(order.type)}</TableCell>
                <TableCell>
                  <span className="text-red-600 font-medium">¥{order.pay_amount}</span>
                </TableCell>
                <TableCell>{getStatusBadge(order.status)}</TableCell>
                <TableCell>{new Date(order.created_at).toLocaleString()}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" onClick={() => viewDetail(order)}>
                    <Eye className="w-4 h-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* 订单详情 */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>订单详情</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">订单号：</span>
                  <span>{selectedOrder.order_no}</span>
                </div>
                <div>
                  <span className="text-gray-500">类型：</span>
                  <span>{getTypeLabel(selectedOrder.type)}</span>
                </div>
                <div>
                  <span className="text-gray-500">订单金额：</span>
                  <span className="text-red-600 font-medium">¥{selectedOrder.total_amount}</span>
                </div>
                <div>
                  <span className="text-gray-500">实付金额：</span>
                  <span className="text-red-600 font-medium">¥{selectedOrder.pay_amount}</span>
                </div>
                <div>
                  <span className="text-gray-500">状态：</span>
                  {getStatusBadge(selectedOrder.status)}
                </div>
                <div>
                  <span className="text-gray-500">下单时间：</span>
                  <span>{new Date(selectedOrder.created_at).toLocaleString()}</span>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium mb-3">订单商品</h4>
                <div className="space-y-3">
                  {selectedOrder.items?.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded">
                      <img 
                        src={item.product_image || '/placeholder.png'} 
                        alt={item.product_name}
                        className="w-16 h-16 rounded object-cover"
                      />
                      <div className="flex-1">
                        <p className="font-medium">{item.product_name}</p>
                        <p className="text-sm text-gray-500">
                          ¥{item.price} × {item.quantity}
                        </p>
                      </div>
                      <div className="text-red-600 font-medium">
                        ¥{item.total_price}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
