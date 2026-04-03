import React, { createContext, useContext, useState, useEffect } from 'react'
import { toast } from 'sonner'

interface Admin {
  id: number
  username: string
  nickname: string
  avatar: string
}

interface AuthContextType {
  admin: Admin | null
  token: string | null
  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const API_BASE_URL = 'http://localhost:8080/api'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [token, setToken] = useState<string | null>(localStorage.getItem('admin_token'))
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (token) {
      fetchAdminInfo()
    }
  }, [token])

  const fetchAdminInfo = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/info`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      const data = await response.json()
      if (data.code === 200) {
        setAdmin(data.data)
      } else {
        logout()
      }
    } catch (error) {
      console.error('获取管理员信息失败:', error)
    }
  }

  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
      })
      const data = await response.json()
      
      if (data.code === 200) {
        const { token, admin } = data.data
        setToken(token)
        setAdmin(admin)
        localStorage.setItem('admin_token', token)
        toast.success('登录成功')
        return true
      } else {
        toast.error(data.message || '登录失败')
        return false
      }
    } catch (error) {
      toast.error('网络错误，请稍后重试')
      return false
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    setToken(null)
    setAdmin(null)
    localStorage.removeItem('admin_token')
    toast.success('已退出登录')
  }

  return (
    <AuthContext.Provider value={{ admin, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
