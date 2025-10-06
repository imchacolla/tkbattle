import { Server, Socket } from 'socket.io'

interface ConnectedUser {
  id: string
  userId?: number
  role?: string
  tournamentId?: number
  matchId?: number
}

export class WebSocketService {
  private static instance: WebSocketService
  private io: Server
  private connectedUsers: Map<string, ConnectedUser> = new Map()

  constructor(io: Server) {
    this.io = io
    this.setupEventHandlers()
  }

  static getInstance(): WebSocketService {
    if (!WebSocketService.instance) {
      throw new Error(
        'WebSocketService no está inicializado. Usa setInstance() primero.',
      )
    }
    return WebSocketService.instance
  }

  static setInstance(instance: WebSocketService): void {
    WebSocketService.instance = instance
  }

  private setupEventHandlers(): void {
    this.io.on('connection', (socket: Socket) => {
      console.log(`🔌 WebSocket client connected: ${socket.id}`)

      // Store user connection
      this.connectedUsers.set(socket.id, { id: socket.id })

      // Authentication handler
      socket.on(
        'authenticate',
        (data: { userId: number; role: string; token: string }) => {
          // Here you would verify the JWT token
          console.log(`👤 User authenticated: ${data.userId} (${data.role})`)

          const user = this.connectedUsers.get(socket.id)
          if (user) {
            user.userId = data.userId
            user.role = data.role
            this.connectedUsers.set(socket.id, user)
          }

          socket.emit('authenticated', { success: true })
        },
      )

      // Join specific tournament room
      socket.on('joinTournament', (tournamentId: number) => {
        socket.join(`tournament:${tournamentId}`)

        const user = this.connectedUsers.get(socket.id)
        if (user) {
          user.tournamentId = tournamentId
          this.connectedUsers.set(socket.id, user)
        }

        console.log(`🏆 User ${socket.id} joined tournament ${tournamentId}`)
        socket.emit('tournamentJoined', { tournamentId })
      })

      // Join specific match room
      socket.on('joinMatch', (matchId: number) => {
        socket.join(`match:${matchId}`)

        const user = this.connectedUsers.get(socket.id)
        if (user) {
          user.matchId = matchId
          this.connectedUsers.set(socket.id, user)
        }

        console.log(`⚔️ User ${socket.id} joined match ${matchId}`)
        socket.emit('matchJoined', { matchId })
      })

      // Leave tournament room
      socket.on('leaveTournament', (tournamentId: number) => {
        socket.leave(`tournament:${tournamentId}`)
        console.log(`🏆 User ${socket.id} left tournament ${tournamentId}`)
      })

      // Leave match room
      socket.on('leaveMatch', (matchId: number) => {
        socket.leave(`match:${matchId}`)
        console.log(`⚔️ User ${socket.id} left match ${matchId}`)
      })

      // Match control events (for operators)
      socket.on('match:start', (data: { matchId: number }) => {
        this.broadcastToMatch(data.matchId, 'match:started', {
          matchId: data.matchId,
          timestamp: new Date().toISOString(),
        })
      })

      socket.on('match:pause', (data: { matchId: number }) => {
        this.broadcastToMatch(data.matchId, 'match:paused', {
          matchId: data.matchId,
          timestamp: new Date().toISOString(),
        })
      })

      socket.on('match:resume', (data: { matchId: number }) => {
        this.broadcastToMatch(data.matchId, 'match:resumed', {
          matchId: data.matchId,
          timestamp: new Date().toISOString(),
        })
      })

      socket.on('match:end', (data: { matchId: number; winner?: string }) => {
        this.broadcastToMatch(data.matchId, 'match:ended', {
          matchId: data.matchId,
          winner: data.winner,
          timestamp: new Date().toISOString(),
        })
      })

      // Scoring events
      socket.on(
        'score:update',
        (data: {
          matchId: number
          competitorColor: string
          points: number
          round: number
        }) => {
          this.broadcastToMatch(data.matchId, 'score:updated', {
            ...data,
            timestamp: new Date().toISOString(),
          })
        },
      )

      // Timer events
      socket.on(
        'timer:update',
        (data: { matchId: number; timeRemaining: number; round: number }) => {
          this.broadcastToMatch(data.matchId, 'timer:updated', {
            ...data,
            timestamp: new Date().toISOString(),
          })
        },
      )

      // Chat events (for live streams)
      socket.on(
        'chat:message',
        (data: { tournamentId: number; message: string; username: string }) => {
          this.broadcastToTournament(data.tournamentId, 'chat:newMessage', {
            ...data,
            timestamp: new Date().toISOString(),
          })
        },
      )

      // Handle disconnection
      socket.on('disconnect', (reason) => {
        console.log(
          `🔌 WebSocket client disconnected: ${socket.id} (${reason})`,
        )
        this.connectedUsers.delete(socket.id)
      })

      // Ping/Pong for connection health
      socket.on('ping', () => {
        socket.emit('pong', { timestamp: new Date().toISOString() })
      })
    })
  }

  // Broadcast to all clients
  public broadcast(event: string, data: any): void {
    this.io.emit(event, data)
  }

  // Broadcast to specific tournament
  public broadcastToTournament(
    tournamentId: number,
    event: string,
    data: any,
  ): void {
    this.io.to(`tournament:${tournamentId}`).emit(event, data)
  }

  // Broadcast to specific match
  public broadcastToMatch(matchId: number, event: string, data: any): void {
    this.io.to(`match:${matchId}`).emit(event, data)
  }

  // Send message to specific user
  public sendToUser(socketId: string, event: string, data: any): void {
    this.io.to(socketId).emit(event, data)
  }

  // Get connected users count
  public getConnectedUsersCount(): number {
    return this.connectedUsers.size
  }

  // Get users in tournament
  public getUsersInTournament(tournamentId: number): ConnectedUser[] {
    return Array.from(this.connectedUsers.values()).filter(
      (user) => user.tournamentId === tournamentId,
    )
  }

  // Get users in match
  public getUsersInMatch(matchId: number): ConnectedUser[] {
    return Array.from(this.connectedUsers.values()).filter(
      (user) => user.matchId === matchId,
    )
  }

  // Broadcast match events with real-time scoring
  public broadcastMatchScoring(
    matchId: number,
    scoringData: {
      judgeId: string
      action: string
      competitor: string
      points: number
      timestamp: string
    },
  ): void {
    this.broadcastToMatch(matchId, 'match:scoring', scoringData)
  }

  // Broadcast serial port status
  public broadcastSerialStatus(status: {
    connected: boolean
    port?: string
    baudRate?: number
    timestamp: string
  }): void {
    this.broadcast('serial:status', status)
  }

  // Broadcast controller button press to all relevant rooms
  public broadcastControllerInput(data: {
    controlId: string
    button: string
    timestamp: Date
    rawValue: number
    hexValue: string
  }): void {
    // Broadcast to all connected clients (for debugging/monitoring)
    this.broadcast('controller:input', data)

    // If there's an active match, broadcast to that match room
    // This would need to be enhanced to track which match is currently active
    // For now, we'll broadcast to all match rooms
    const activeMatches = this.getActiveMatches()
    activeMatches.forEach((matchId) => {
      this.broadcastToMatch(matchId, 'controller:input', data)
    })
  }

  // Helper method to get active matches (this would need to be implemented)
  private getActiveMatches(): number[] {
    // This is a placeholder - you would get this from your database
    // or maintain a list of currently active matches
    const activeMatches: number[] = []

    this.connectedUsers.forEach((user) => {
      if (user.matchId && !activeMatches.includes(user.matchId)) {
        activeMatches.push(user.matchId)
      }
    })

    return activeMatches
  }

  // Broadcast notification to specific users by role
  public broadcastToRole(role: string, event: string, data: any): void {
    Array.from(this.connectedUsers.entries())
      .filter(([_, user]) => user.role === role)
      .forEach(([socketId, _]) => {
        this.sendToUser(socketId, event, data)
      })
  }

  // Get server statistics
  public getStats(): {
    connectedUsers: number
    totalRooms: number
    usersByRole: Record<string, number>
  } {
    const usersByRole: Record<string, number> = {}

    this.connectedUsers.forEach((user) => {
      if (user.role) {
        usersByRole[user.role] = (usersByRole[user.role] || 0) + 1
      }
    })

    return {
      connectedUsers: this.connectedUsers.size,
      totalRooms: this.io.sockets.adapter.rooms.size,
      usersByRole,
    }
  }
}
