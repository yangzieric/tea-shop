import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Plus, Search, Edit, Trash2, Play } from 'lucide-react'
import { toast } from 'sonner'

const API_BASE_URL = 'http://localhost:8080/api'

interface Course {
  id: number
  name: string
  category_id: number
  description: string
  content: string
  price: number
  access_times: number
  valid_days: number
  cover_image: string
  video_url: string
  duration: number
  status: number
}

interface Category {
  id: number
  name: string
}

export default function Courses() {
  const [courses, setCourses] = useState<Course[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState<Course | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    description: '',
    content: '',
    price: '',
    access_times: '1',
    valid_days: '365',
    cover_image: '',
    video_url: '',
    duration: '',
    status: '1'
  })

  useEffect(() => {
    fetchCourses()
    fetchCategories()
  }, [])

  const fetchCourses = async () => {
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/courses?page=1&page_size=100`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.code === 200) {
        setCourses(data.data.list)
      }
    } catch (error) {
      toast.error('获取课程列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/course-categories`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.code === 200) {
        setCategories(data.data)
      }
    } catch (error) {
      console.error('获取分类失败:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem('admin_token')
      const url = editingCourse 
        ? `${API_BASE_URL}/admin/courses/${editingCourse.id}`
        : `${API_BASE_URL}/admin/courses`
      
      const response = await fetch(url, {
        method: editingCourse ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          price: parseFloat(formData.price),
          access_times: parseInt(formData.access_times),
          valid_days: parseInt(formData.valid_days),
          duration: parseInt(formData.duration) || 0,
          category_id: parseInt(formData.category_id)
        })
      })

      const data = await response.json()
      if (data.code === 200) {
        toast.success(editingCourse ? '更新成功' : '创建成功')
        setIsDialogOpen(false)
        fetchCourses()
        resetForm()
      } else {
        toast.error(data.message || '操作失败')
      }
    } catch (error) {
      toast.error('网络错误')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个课程吗？')) return
    
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/courses/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.code === 200) {
        toast.success('删除成功')
        fetchCourses()
      }
    } catch (error) {
      toast.error('删除失败')
    }
  }

  const openEditDialog = (course: Course) => {
    setEditingCourse(course)
    setFormData({
      name: course.name,
      category_id: course.category_id.toString(),
      description: course.description,
      content: course.content,
      price: course.price.toString(),
      access_times: course.access_times.toString(),
      valid_days: course.valid_days.toString(),
      cover_image: course.cover_image,
      video_url: course.video_url,
      duration: course.duration.toString(),
      status: course.status.toString()
    })
    setIsDialogOpen(true)
  }

  const openCreateDialog = () => {
    setEditingCourse(null)
    resetForm()
    setIsDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: '',
      category_id: '',
      description: '',
      content: '',
      price: '',
      access_times: '1',
      valid_days: '365',
      cover_image: '',
      video_url: '',
      duration: '',
      status: '1'
    })
  }

  const filteredCourses = courses.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getStatusBadge = (status: number) => {
    switch (status) {
      case 1: return <Badge className="bg-green-100 text-green-700">上架</Badge>
      case 0: return <Badge className="bg-gray-100 text-gray-700">下架</Badge>
      case 2: return <Badge className="bg-red-100 text-red-700">推荐</Badge>
      default: return <Badge>未知</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">课程管理</h1>
          <p className="text-gray-500 mt-1">管理茶艺课程内容</p>
        </div>
        <Button onClick={openCreateDialog} className="bg-green-600 hover:bg-green-700">
          <Plus className="w-4 h-4 mr-2" />
          添加课程
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="搜索课程..."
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
              <TableHead>课程</TableHead>
              <TableHead>分类</TableHead>
              <TableHead>价格</TableHead>
              <TableHead>学习次数</TableHead>
              <TableHead>有效期</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCourses.map((course) => (
              <TableRow key={course.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <img 
                      src={course.cover_image || '/placeholder.png'} 
                      alt={course.name}
                      className="w-12 h-12 rounded object-cover"
                    />
                    <div>
                      <p className="font-medium">{course.name}</p>
                      <p className="text-sm text-gray-500">{course.duration}分钟</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {categories.find(c => c.id === course.category_id)?.name || '-'}
                </TableCell>
                <TableCell>
                  <span className="text-red-600 font-medium">¥{course.price}</span>
                </TableCell>
                <TableCell>{course.access_times}次</TableCell>
                <TableCell>{course.valid_days}天</TableCell>
                <TableCell>{getStatusBadge(course.status)}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" onClick={() => openEditDialog(course)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(course.id)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* 添加/编辑对话框 */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingCourse ? '编辑课程' : '添加课程'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>课程名称</Label>
                <Input 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label>分类</Label>
                <select 
                  className="w-full border rounded-md px-3 py-2"
                  value={formData.category_id}
                  onChange={e => setFormData({...formData, category_id: e.target.value})}
                  required
                >
                  <option value="">请选择</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>价格</Label>
                <Input 
                  type="number"
                  step="0.01"
                  value={formData.price} 
                  onChange={e => setFormData({...formData, price: e.target.value})}
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label>学习次数</Label>
                <Input 
                  type="number"
                  value={formData.access_times} 
                  onChange={e => setFormData({...formData, access_times: e.target.value})}
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label>有效期(天)</Label>
                <Input 
                  type="number"
                  value={formData.valid_days} 
                  onChange={e => setFormData({...formData, valid_days: e.target.value})}
                  required 
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>视频时长(分钟)</Label>
                <Input 
                  type="number"
                  value={formData.duration} 
                  onChange={e => setFormData({...formData, duration: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>状态</Label>
                <select 
                  className="w-full border rounded-md px-3 py-2"
                  value={formData.status}
                  onChange={e => setFormData({...formData, status: e.target.value})}
                >
                  <option value="1">上架</option>
                  <option value="0">下架</option>
                  <option value="2">推荐</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>封面图片URL</Label>
              <Input 
                value={formData.cover_image} 
                onChange={e => setFormData({...formData, cover_image: e.target.value})}
                placeholder="https://..."
              />
            </div>

            <div className="space-y-2">
              <Label>视频URL</Label>
              <Input 
                value={formData.video_url} 
                onChange={e => setFormData({...formData, video_url: e.target.value})}
                placeholder="https://..."
              />
            </div>

            <div className="space-y-2">
              <Label>课程简介</Label>
              <textarea 
                className="w-full border rounded-md px-3 py-2 min-h-[60px]"
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label>课程内容</Label>
              <textarea 
                className="w-full border rounded-md px-3 py-2 min-h-[120px]"
                value={formData.content}
                onChange={e => setFormData({...formData, content: e.target.value})}
                placeholder="支持HTML格式"
              />
            </div>

            <div className="flex justify-end gap-4 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                取消
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700">
                {editingCourse ? '保存' : '创建'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
