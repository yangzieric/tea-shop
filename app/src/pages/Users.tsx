import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Search, Lock, Unlock } from 'lucide-react'
import { toast } from 'sonner'

const API_BASE_URL = 'http://localhost:8080/api'

interface User {
  id: number
  openid: string
  nickname: string
  avatar: string
  phone: string
  status: number
  last_login_at: string
  created_at: string
}

export default function Users() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/users?page=1&page_size=100`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.code === 200) {
        setUsers(data.data.list)
      }
    } catch (error) {
      toast.error('获取用户列表失败')
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (userId: number, newStatus: number) => {
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      })
      const data = await response.json()
      if (data.code === 200) {
        toast.success(newStatus === 1 ? '用户已解禁' : '用户已禁用')
        fetchUsers()
      }
    } catch (error) {
      toast.error('操作失败')
    }
  }

  const getStatusBadge = (status: number) => {
    switch (status) {
      case 1: return <Badge className="bg-green-100 text-green-700">正常</Badge>
      case 0: return <Badge className="bg-red-100 text-red-700">禁用</Badge>
      default: return <Badge>未知</Badge>
    }
  }

  const filteredUsers = users.filter(u => 
    u.nickname?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.phone?.includes(searchQuery)
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">用户管理</h1>
        <p className="text-gray-500 mt-1">管理小程序用户</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="搜索用户昵称或手机号..."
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
              <TableHead>用户</TableHead>
              <TableHead>手机号</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>注册时间</TableHead>
              <TableHead>最后登录</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <img 
                      src={user.avatar || '/default-avatar.png'} 
                      alt={user.nickname}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <span className="font-medium">{user.nickname || '未设置昵称'}</span>
                  </div>
                </TableCell>
                <TableCell>{user.phone || '-'}</TableCell>
                <TableCell>{getStatusBadge(user.status)}</TableCell>
                <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                <TableCell>
                  {user.last_login_at 
                    ? new Date(user.last_login_at).toLocaleString() 
                    : '-'}
                </TableCell>
                <TableCell className="text-right">
                  {user.status === 1 ? (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => handleStatusChange(user.id, 0)}
                      className="text-red-500"
                    >
                      <Lock className="w-4 h-4 mr-1" />
                      禁用
                    </Button>
                  ) : (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => handleStatusChange(user.id, 1)}
                      className="text-green-500"
                    >
                      <Unlock className="w-4 h-4 mr-1" />
                      解禁
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
