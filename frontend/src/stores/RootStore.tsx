import { createContext, useContext, ReactNode } from 'react'
import { makeAutoObservable } from 'mobx'

// 根Store - 管理所有子Store
class RootStore {
  constructor() {
    makeAutoObservable(this)
  }

  // 子Store将在后续添加
  // documentStore: DocumentStore
  // chatStore: ChatStore
  // memoryStore: MemoryStore
  // learningStore: LearningStore
}

// 创建单例
const rootStore = new RootStore()

// React Context
const RootStoreContext = createContext<RootStore | null>(null)

// Provider组件
export function RootStoreProvider({ children }: { children: ReactNode }) {
  return (
    <RootStoreContext.Provider value={rootStore}>
      {children}
    </RootStoreContext.Provider>
  )
}

// Hook
export function useRootStore() {
  const store = useContext(RootStoreContext)
  if (!store) {
    throw new Error('useRootStore must be used within RootStoreProvider')
  }
  return store
}

export { rootStore, RootStore }
