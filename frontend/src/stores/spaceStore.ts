import { makeAutoObservable, runInAction } from 'mobx'
import type { KnowledgeSpace, CreateSpaceRequest, UpdateSpaceRequest } from '../types'
import * as api from '../services/api'

class SpaceStore {
  spaces: KnowledgeSpace[] = []
  currentSpace: KnowledgeSpace | null = null
  isLoading = false
  error: string | null = null

  constructor() {
    makeAutoObservable(this)
  }

  get defaultSpace(): KnowledgeSpace | undefined {
    return this.spaces.find(s => s.isDefault)
  }

  getSpaceById(id: string): KnowledgeSpace | undefined {
    return this.spaces.find(s => s.id === id)
  }

  async loadSpaces() {
    this.isLoading = true
    this.error = null

    try {
      const spaces = await api.getSpaces()
      runInAction(() => {
        this.spaces = spaces
        this.isLoading = false
      })
    } catch (e) {
      runInAction(() => {
        this.isLoading = false
        this.error = e instanceof Error ? e.message : '加载知识空间失败'
      })
    }
  }

  async loadSpace(spaceId: string) {
    this.isLoading = true
    this.error = null

    try {
      const space = await api.getSpace(spaceId)
      runInAction(() => {
        this.currentSpace = space
        this.isLoading = false
      })
    } catch (e) {
      runInAction(() => {
        this.isLoading = false
        this.error = e instanceof Error ? e.message : '加载知识空间失败'
      })
    }
  }

  async createSpace(data: CreateSpaceRequest): Promise<KnowledgeSpace | null> {
    this.isLoading = true
    this.error = null

    try {
      const space = await api.createSpace(data)
      runInAction(() => {
        this.spaces.push(space)
        this.isLoading = false
      })
      return space
    } catch (e) {
      runInAction(() => {
        this.isLoading = false
        this.error = e instanceof Error ? e.message : '创建知识空间失败'
      })
      return null
    }
  }

  async updateSpace(spaceId: string, data: UpdateSpaceRequest): Promise<KnowledgeSpace | null> {
    this.isLoading = true
    this.error = null

    try {
      const space = await api.updateSpace(spaceId, data)
      runInAction(() => {
        const index = this.spaces.findIndex(s => s.id === spaceId)
        if (index !== -1) {
          this.spaces[index] = space
        }
        if (this.currentSpace?.id === spaceId) {
          this.currentSpace = space
        }
        this.isLoading = false
      })
      return space
    } catch (e) {
      runInAction(() => {
        this.isLoading = false
        this.error = e instanceof Error ? e.message : '更新知识空间失败'
      })
      return null
    }
  }

  async deleteSpace(spaceId: string, deleteDocuments = false): Promise<boolean> {
    this.isLoading = true
    this.error = null

    try {
      await api.deleteSpace(spaceId, deleteDocuments)
      runInAction(() => {
        this.spaces = this.spaces.filter(s => s.id !== spaceId)
        if (this.currentSpace?.id === spaceId) {
          this.currentSpace = null
        }
        this.isLoading = false
      })
      return true
    } catch (e) {
      runInAction(() => {
        this.isLoading = false
        this.error = e instanceof Error ? e.message : '删除知识空间失败'
      })
      return false
    }
  }

  setCurrentSpace(space: KnowledgeSpace | null) {
    this.currentSpace = space
  }

  clearError() {
    this.error = null
  }

  reset() {
    this.spaces = []
    this.currentSpace = null
    this.isLoading = false
    this.error = null
  }
}

export const spaceStore = new SpaceStore()
