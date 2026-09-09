import { v4 as uuidv4 } from 'uuid'

export function generateToken(): string {
  return uuidv4().replace(/-/g, '')
}

export function generateEvaluatorTokens(): {
  token30: string
  token60: string
  token90: string
  token180: string
} {
  return {
    token30: generateToken(),
    token60: generateToken(),
    token90: generateToken(),
    token180: generateToken(),
  }
}

export function generateApproverToken(): string {
  return generateToken()
}