import { apiUpload } from '@/shared/api/client'

export function uploadImage(file: File) {
  return apiUpload<{ imageUrl: string }>('/uploads', file)
}
