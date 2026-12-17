import type { GameEnv } from '@/api/server'
import { http } from '@/utils/request'

export const getGameEnvList = () => http.get<GameEnv[]>('/game-env')
