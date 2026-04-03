import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Plus, Search, Edit, Trash2, Image } from 'lucide-react'
import { toast } from 'sonner'

const API_BASE_URL = 'http://localhost:8080/api'

interface Product {
  id: number
  name: string
  category_id: number
  description: string
  price: number
  origin_price: number
  stock: number
  sales: number
  cover_image: string
  origin: string
  weight: string
  status: number
}

interface Category {
  id: number
  name: string
}

export default function Products() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    description: '',
    price: '',
    origin_price: '',
    stock: '',
    cover_image: '',
    origin: '',
    weight: '',
    status: '1'
  })

  useEffect(() => {
    fetchProducts()
    fetchCategories()
  }, [])

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/products?page=1&page_size=100`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.code === 200) {
        setProducts(data.data.list)
      }
    } catch (error) {
      toast.error('获取商品列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/product-categories`, {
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
      const url = editingProduct 
        ? `${API_BASE_URL}/admin/products/${editingProduct.id}`
        : `${API_BASE_URL}/admin/products`
      
      const response = await fetch(url, {
        method: editingProduct ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          price: parseFloat(formData.price),
          origin_price: parseFloat(formData.origin_price),
          stock: parseInt(formData.stock),
          category_id: parseInt(formData.category_id)
        })
      })

      const data = await response.json()
      if (data.code === 200) {
        toast.success(editingProduct ? '更新成功' : '创建成功')
        setIsDialogOpen(false)
        fetchProducts()
        resetForm()
      } else {
        toast.error(data.message || '操作失败')
      }
    } catch (error) {
      toast.error('网络错误')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个商品吗？')) return
    
    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch(`${API_BASE_URL}/admin/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.code === 200) {
        toast.success('删除成功')
        fetchProducts()
      }
    } catch (error) {
      toast.error('删除失败')
    }
  }

  const openEditDialog = (product: Product) => {
    setEditingProduct(product)
    setFormData({
      name: product.name,
      category_id: product.category_id.toString(),
      description: product.description,
      price: product.price.toString(),
      origin_price: product.origin_price.toString(),
      stock: product.stock.toString(),
      cover_image: product.cover_image,
      origin: product.origin,
      weight: product.weight,
      status: product.status.toString()
    })
    setIsDialogOpen(true)
  }

  const openCreateDialog = () => {
    setEditingProduct(null)
    resetForm()
    setIsDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: '',
      category_id: '',
      description: '',
      price: '',
      origin_price: '',
      stock: '',
      cover_image: '',
      origin: '',
      weight: '',
      status: '1'
    })
  }

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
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
          <h1 className="text-3xl font-bold text-gray-900">商品管理</h1>
          <p className="text-gray-500 mt-1">管理茶叶商品信息</p>
        </div>
        <Button onClick={openCreateDialog} className="bg-green-600 hover:bg-green-700">
          <Plus className="w-4 h-4 mr-2" />
          添加商品
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="搜索商品..."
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
              <TableHead>商品</TableHead>
              <TableHead>分类</TableHead>
              <TableHead>价格</TableHead>
              <TableHead>库存</TableHead>
              <TableHead>销量</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProducts.map((product) => (
              <TableRow key={product.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <img 
                      src={product.cover_image || '/placeholder.png'} 
                      alt={product.name}
                      className="w-12 h-12 rounded object-cover"
                    />
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-gray-500">{product.origin} · {product.weight}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {categories.find(c => c.id === product.category_id)?.name || '-'}
                </TableCell>
                <TableCell>
                  <span className="text-red-600 font-medium">¥{product.price}</span>
                  {product.origin_price > product.price && (
                    <span className="text-gray-400 line-through text-sm ml-2">¥{product.origin_price}</span>
                  )}
                </TableCell>
                <TableCell>{product.stock}</TableCell>
                <TableCell>{product.sales}</TableCell>
                <TableCell>{getStatusBadge(product.status)}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" onClick={() => openEditDialog(product)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(product.id)}>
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
            <DialogTitle>{editingProduct ? '编辑商品' : '添加商品'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>商品名称</Label>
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
                <Label>售价</Label>
                <Input 
                  type="number"
                  step="0.01"
                  value={formData.price} 
                  onChange={e => setFormData({...formData, price: e.target.value})}
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label>原价</Label>
                <Input 
                  type="number"
                  step="0.01"
                  value={formData.origin_price} 
                  onChange={e => setFormData({...formData, origin_price: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>库存</Label>
                <Input 
                  type="number"
                  value={formData.stock} 
                  onChange={e => setFormData({...formData, stock: e.target.value})}
                  required 
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>产地</Label>
                <Input 
                  value={formData.origin} 
                  onChange={e => setFormData({...formData, origin: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>规格</Label>
                <Input 
                  value={formData.weight} 
                  onChange={e => setFormData({...formData, weight: e.target.value})}
                  placeholder="如：500g"
                />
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
              <Label>商品描述</Label>
              <textarea 
                className="w-full border rounded-md px-3 py-2 min-h-[80px]"
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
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

            <div className="flex justify-end gap-4 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                取消
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700">
                {editingProduct ? '保存' : '创建'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
