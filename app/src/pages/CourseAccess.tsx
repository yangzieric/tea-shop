import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Search, Plus, Minus } from 'lucide-react'
import { toast } from 'sonner'

const API_BASE_URL = 'http://localhost:8080/api'

interface CourseAccess {
  id: number
  user_id: number
  course_id: number
  remain_times: number
  total_times: number
  valid_start_at: string
  valid_end_at: string
  last_access_at: string
  course: {
    id: number
    name: string
    cover_image: string
  }
}

interface User {
  id: number
  nickname: string
  phone: string
}

interface Course {
  id: number
  name: string
}

export default function CourseAccess() {
  const [accesses, setAccesses] = useState<CourseAccess[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [searchUserId, setSearchUserId] = useState('')
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isDeductDialogOpen, setIsDeductDialogOpen] = useState(false)
  const [selectedAccess, setSelectedAccess] = useState<CourseAccess | null>(null)
  const [formData, setFormData] = useState({
    user_id: '',
    course_id: '',
    access_times: '1'
  })
  const [deductTimes, setDeductTimes] = useState('1')

  useEffect(() => {
    fetchCourses()
    fetchUsers()
  }, [])

  const fetchCourses = async () => {
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/courses?page=1&page_size=100`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.code === 200) {
        setCourses(data.data.list.map((c: any) => ({ id: c.id, name: c.name })))
      }
    } catch (error) {
      console.error('获取课程失败:', error)
    }
  }

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/users?page=1&page_size=100`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.code === 200) {
        setUsers(data.data.list.map((u: any) => ({ 
          id: u.id, 
          nickname: u.nickname,
          phone: u.phone 
        })))
      }
    } catch (error) {
      console.error('获取用户失败:', error)
    }
  }

  const fetchAccesses = async (userId: string) => {
    if (!userId) return
    
    setLoading(true)
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/user-course-accesses?user_id=${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.code === 200) {
        setAccesses(data.data)
      }
    } catch (error) {
      toast.error('获取权限列表失败')
    } finally {
      setLoading(false)
    }
  }

  const handleAddAccess = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/user-course-accesses`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: parseInt(formData.user_id),
          course_id: parseInt(formData.course_id),
          access_times: parseInt(formData.access_times)
        })
      })
      const data = await response.json()
      if (data.code === 200) {
        toast.success('添加权限成功')
        setIsAddDialogOpen(false)
        fetchAccesses(searchUserId)
        setFormData({ user_id: '', course_id: '', access_times: '1' })
      } else {
        toast.error(data.message || '添加失败')
      }
    } catch (error) {
      toast.error('网络错误')
    }
  }

  const handleDeduct = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAccess) return

    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/user-course-accesses/deduct`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: selectedAccess.user_id,
          course_id: selectedAccess.course_id,
          times: parseInt(deductTimes)
        })
      })
      const data = await response.json()
      if (data.code === 200) {
        toast.success('扣减成功')
        setIsDeductDialogOpen(false)
        fetchAccesses(searchUserId)
        setDeductTimes('1')
      } else {
        toast.error(data.message || '扣减失败')
      }
    } catch (error) {
      toast.error('网络错误')
    }
  }

  const openDeductDialog = (access: CourseAccess) => {
    setSelectedAccess(access)
    setIsDeductDialogOpen(true)
  }

  const getUserInfo = (userId: number) => {
    return users.find(u => u.id === userId)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">课程权限管理</h1>
          <p className="text-gray-500 mt-1">管理用户的课程学习权限</p>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)} className="bg-green-600 hover:bg-green-700">
          <Plus className="w-4 h-4 mr-2" />
          添加权限
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <select
            className="w-full border rounded-md pl-10 pr-3 py-2"
            value={searchUserId}
            onChange={(e) => {
              setSearchUserId(e.target.value)
              fetchAccesses(e.target.value)
            }}
          >
            <option value="">选择用户</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>
                {u.nickname || '未命名'} {u.phone ? `(${u.phone})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>用户</TableHead>
              <TableHead>课程</TableHead>
              <TableHead>剩余次数</TableHead>
              <TableHead>总次数</TableHead>
              <TableHead>有效期至</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accesses.map((access) => {
              const user = getUserInfo(access.user_id)
              return (
                <TableRow key={access.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{user?.nickname || '未命名'}</p>
                      <p className="text-sm text-gray-500">{user?.phone}</p>
                    </div>
                  </TableCell>
                  <TableCell>{access.course?.name}</TableCell>
                  <TableCell>
                    <span className={`font-medium ${access.remain_times > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {access.remain_times}次
                    </span>
                  </TableCell>
                  <TableCell>{access.total_times}次</TableCell>
                  <TableCell>
                    {access.valid_end_at 
                      ? new Date(access.valid_end_at).toLocaleDateString() 
                      : '永久'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => openDeductDialog(access)}
                      disabled={access.remain_times <= 0}
                    >
                      <Minus className="w-4 h-4 mr-1" />
                      扣减次数
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        {accesses.length === 0 && !loading && searchUserId && (
          <div className="text-center py-8 text-gray-500">
            该用户暂无课程权限
          </div>
        )}
      </div>

      {/* 添加权限对话框 */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加课程权限</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddAccess} className="space-y-4">
            <div className="space-y-2">
              <Label>选择用户</Label>
              <select
                className="w-full border rounded-md px-3 py-2"
                value={formData.user_id}
                onChange={e => setFormData({...formData, user_id: e.target.value})}
                required
              >
                <option value="">请选择</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.nickname || '未命名'} {u.phone ? `(${u.phone})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>选择课程</Label>
              <select
                className="w-full border rounded-md px-3 py-2"
                value={formData.course_id}
                onChange={e => setFormData({...formData, course_id: e.target.value})}
                required
              >
                <option value="">请选择</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>次数</Label>
              <Input
                type="number"
                min="1"
                value={formData.access_times}
                onChange={e => setFormData({...formData, access_times: e.target.value})}
                required
              />
            </div>
            <div className="flex justify-end gap-4 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                取消
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700">
                添加
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 扣减次数对话框 */}
      <Dialog open={isDeductDialogOpen} onOpenChange={setIsDeductDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>扣减学习次数</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleDeduct} className="space-y-4">
            <div className="p-4 bg-gray-50 rounded">
              <p className="text-sm text-gray-600">
                课程：{selectedAccess?.course?.name}
              </p>
              <p className="text-sm text-gray-600">
                当前剩余次数：{selectedAccess?.remain_times}次
              </p>
            </div>
            <div className="space-y-2">
              <Label>扣减次数</Label>
              <Input
                type="number"
                min="1"
                max={selectedAccess?.remain_times}
                value={deductTimes}
                onChange={e => setDeductTimes(e.target.value)}
                required
              />
            </div>
            <div className="flex justify-end gap-4 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsDeductDialogOpen(false)}>
                取消
              </Button>
              <Button type="submit" className="bg-red-600 hover:bg-red-700">
                确认扣减
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
