import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayInit } from '@nestjs/websockets';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Server, Socket } from 'socket.io';
import { PrismaService } from '../../../prisma/prisma.service';
import type { JwtPayload } from '../../../auth/types/jwt-payload.type';
@WebSocketGateway({ namespace: '/notifications', transports: ['websocket'] })
export class NotificationsGateway implements OnGatewayInit, OnGatewayConnection {
 @WebSocketServer() server!: Server;
 constructor(private readonly jwt: JwtService, private readonly config: ConfigService, private readonly prisma: PrismaService) {}
 afterInit(server: Server) {
  server.use(async (socket, next) => {
   try {
    const origin = socket.handshake.headers.origin;
    if (origin && origin !== this.config.getOrThrow<string>('CLIENT_URL')) throw new Error();
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string') throw new Error();
    const p = await this.jwt.verifyAsync<JwtPayload & { exp: number }>(token, { algorithms: ['HS256'] });
    if (!p.sub || !p.sid || !p.exp) throw new Error();
    const session = await this.prisma.session.findFirst({ where: { id:p.sid, userId:p.sub, revokedAt:null, expiresAt:{gt:new Date()}, user:{isActive:true} }, select:{id:true, expiresAt:true} });
    if (!session) throw new Error();
    socket.data.userId = p.sub; socket.data.sessionId = p.sid;
    socket.data.expiresAt = Math.min(p.exp*1000, session.expiresAt.getTime());
    next();
   } catch { next(new Error('Unauthorized')); }
  });
 }
 async handleConnection(socket: Socket) {
  await socket.join(`user:${socket.data.userId}`);
  const timer = setTimeout(() => socket.disconnect(true), Math.max(0, Math.min(2147483647, socket.data.expiresAt-Date.now())));
  socket.once('disconnect', () => clearTimeout(timer));
 }
 async publish(userId: string, event: string, payload: unknown) {
  if (!this.server) return;
  const sockets = await this.server.in(`user:${userId}`).fetchSockets();
  for (const socket of sockets) {
   const valid = socket.data.expiresAt > Date.now() && await this.prisma.session.findFirst({where:{id:socket.data.sessionId,userId,revokedAt:null,expiresAt:{gt:new Date()},user:{isActive:true}},select:{id:true}});
   if (valid) socket.emit(event,payload); else socket.disconnect(true);
  }
 }
}
