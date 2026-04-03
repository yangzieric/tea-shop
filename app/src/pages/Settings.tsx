import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'

export default function Settings() {
  const [passwordForm, setPasswordForm] = useState({
    old_password: '',
    new_password: '',
    confirm_password: ''
  })

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error('两次输入的新密码不一致')
      return
    }

    if (passwordForm.new_password.length < 6) {
      toast.error('新密码长度不能少于6位')
      return
    }

    try {
      const token = localStorage.getItem('admin_token')
      const response = await fetch('http://localhost:8080/api/admin/password', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          old_password: passwordForm.old_password,
          new_password: passwordForm.new_password
        })
      })
      const data = await response.json()
      if (data.code === 200) {
        toast.success('密码修改成功')
        setPasswordForm({
          old_password: '',
          new_password: '',
          confirm_password: ''
        })
      } else {
        toast.error(data.message || '修改失败')
      }
    } catch (error) {
      toast.error('网络错误')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">系统设置</h1>
        <p className="text-gray-500 mt-1">管理系统配置</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 修改密码 */}
        <Card>
          <CardHeader>
            <CardTitle>修改密码</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div className="space-y-2">
                <Label>原密码</Label>
                <Input
                  type="password"
                  value={passwordForm.old_password}
                  onChange={e => setPasswordForm({...passwordForm, old_password: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>新密码</Label>
                <Input
                  type="password"
                  value={passwordForm.new_password}
                  onChange={e => setPasswordForm({...passwordForm, new_password: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>确认新密码</Label>
                <Input
                  type="password"
                  value={passwordForm.confirm_password}
                  onChange={e => setPasswordForm({...passwordForm, confirm_password: e.target.value})}
                  required
                />
              </div>
              <Button type="submit" className="bg-green-600 hover:bg-green-700">
                修改密码
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 系统信息 */}
        <Card>
          <CardHeader>
            <CardTitle>系统信息</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-500">系统名称</span>
                <span className="font-medium">茗茶轩后台管理系统</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-500">版本号</span>
                <span className="font-medium">v1.0.0</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-500">后端框架</span>
                <span className="font-medium">Go + Gin</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-500">前端框架</span>
                <span className="font-medium">React + shadcn/ui</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-gray-500">数据库</span>
                <span className="font-medium">MySQL + Redis</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
