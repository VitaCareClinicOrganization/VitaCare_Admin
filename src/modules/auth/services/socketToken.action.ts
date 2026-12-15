'use server'

import { cookies } from 'next/headers'

export async function getSocketTokenAction(): Promise<string | null> {
  try {
    const cookieStore = await cookies()
    return cookieStore.get('token')?.value || null
  } catch {
    return null
  }
}
