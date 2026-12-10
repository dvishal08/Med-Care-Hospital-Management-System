import { create } from 'zustand'
import toast from 'react-hot-toast'

export const useNotificationStore = create((set) => ({
  notifications: [],
  addNotification: (message, type = 'info') => {
    set((state) => ({
      notifications: [...state.notifications, { id: Date.now(), message, type, read: false }]
    }))
    
    // Also trigger toast
    if (type === 'success') toast.success(message);
    else if (type === 'error') toast.error(message);
    else toast(message);
  },
  markAsRead: (id) => set((state) => ({
    notifications: state.notifications.map(n => n.id === id ? { ...n, read: true } : n)
  })),
  clearAll: () => set({ notifications: [] })
}))
