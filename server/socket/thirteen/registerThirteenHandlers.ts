import { Server, Socket } from "socket.io";
import { getRoom, setRoom, getAllRooms } from "./thirteenStateStore";
import { createRoom, joinRoom, leaveRoom, setReady } from "./thirteenRoomService";
import { startMatch, dealNextHand, processPlay, processPass, getFullDeck } from "./thirteenMatchService";
import { validatePlay } from "./thirteenRuleEngine";
import type { FullRoomData } from "./thirteenStateStore";

export function registerThirteenHandlers(io: Server, socket: Socket) {
  socket.on("room:create", ({ playerName }: { playerName: string }) => {
    try {
      const { roomId, playerId } = createRoom(socket.id, playerName);
      socket.join(roomId);
      socket.emit("room:created", { roomId, playerId });
      const data = getRoom(roomId)!;
      io.to(roomId).emit("room:state", { room: data.room });
    } catch (e: unknown) {
      socket.emit("error:event", { code: "CREATE_FAILED", message: (e as Error).message });
    }
  });

  socket.on("room:join", ({ roomId, playerName }: { roomId: string; playerName: string }) => {
    try {
      const result = joinRoom(socket.id, roomId, playerName);
      if ("error" in result) {
        socket.emit("error:event", { code: "JOIN_FAILED", message: result.error });
        return;
      }
      socket.join(roomId);
      socket.emit("room:joined", { roomId, playerId: result.playerId });
      const data = getRoom(roomId)!;
      io.to(roomId).emit("room:state", { room: data.room });
    } catch (e: unknown) {
      socket.emit("error:event", { code: "JOIN_FAILED", message: (e as Error).message });
    }
  });

  socket.on("room:leave", ({ roomId, playerId }: { roomId: string; playerId: string }) => {
    const { roomEmpty } = leaveRoom(roomId, playerId);
    socket.leave(roomId);
    if (!roomEmpty) {
      const data = getRoom(roomId)!;
      io.to(roomId).emit("room:state", { room: data.room });
    }
  });

  socket.on("room:ready", ({ roomId, playerId, ready }: { roomId: string; playerId: string; ready: boolean }) => {
    setReady(roomId, playerId, ready);
    const data = getRoom(roomId);
    if (data) io.to(roomId).emit("room:state", { room: data.room });
  });

  socket.on("match:start", ({ roomId, playerId }: { roomId: string; playerId: string }) => {
    const data = getRoom(roomId);
    if (!data) { socket.emit("error:event", { code: "NO_ROOM", message: "Room not found" }); return; }
    if (data.room.hostPlayerId !== playerId) { socket.emit("error:event", { code: "NOT_HOST", message: "Only host can start" }); return; }
    if (data.room.players.length < 2) { socket.emit("error:event", { code: "NOT_ENOUGH_PLAYERS", message: "Need at least 2 players" }); return; }

    const updated = startMatch(roomId);
    if (!updated) { socket.emit("error:event", { code: "START_FAILED", message: "Failed to start match" }); return; }

    io.to(roomId).emit("match:started", { match: updated.match, hand: updated.hand });

    const fullDeck = updated.fullDeck || [];
    const cardMap = new Map(fullDeck.map(c => [c.id, c]));

    for (const player of updated.room.players) {
      const socketId = updated.playerIdToSocketId.get(player.id);
      if (!socketId) continue;
      const cardIds = updated.playerHands.get(player.id) || [];
      const cards = cardIds.map(id => cardMap.get(id)).filter(Boolean);
      io.to(socketId).emit("hand:dealt", {
        handId: updated.hand!.id,
        yourCards: cards,
        startingPlayerId: updated.hand!.startingPlayerId,
        startingSeatIndex: updated.room.players.find(p => p.id === updated.hand!.startingPlayerId)?.seatIndex ?? 0,
      });
    }

    io.to(roomId).emit("turn:started", {
      currentPlayerId: updated.hand!.currentPlayerId,
      currentSeatIndex: updated.room.players.find(p => p.id === updated.hand!.currentPlayerId)?.seatIndex ?? 0,
      tablePlay: null,
      controlPlayerId: null,
    });
  });

  socket.on("hand:play", ({ roomId, playerId, cardIds }: { roomId: string; playerId: string; cardIds: string[] }) => {
    const data = getRoom(roomId);
    if (!data || !data.hand) { socket.emit("error:event", { code: "NO_HAND", message: "No active hand" }); return; }

    const cardMap = getFullDeck(roomId);
    const playerCardIds = data.playerHands.get(playerId) || [];
    const isFirstPlay = data.hand.handNumber === 1 && !data.hand.tablePlay;

    const validation = validatePlay(
      playerId, cardIds, cardMap, playerCardIds,
      data.hand.tablePlay, isFirstPlay, data.hand.currentPlayerId
    );
    if (!validation.valid) {
      socket.emit("play:rejected", { reason: validation.reason });
      return;
    }

    const result = processPlay(roomId, playerId, validation.tablePlay!);
    if (!result) { socket.emit("error:event", { code: "PLAY_FAILED", message: "Failed to process play" }); return; }

    const playedCards = cardIds.map(id => cardMap.get(id)).filter(Boolean);
    io.to(roomId).emit("play:accepted", {
      playerId, playedCards, tablePlay: validation.tablePlay!,
      nextPlayerId: result.data.hand?.currentPlayerId || "",
    });

    if (result.handEnded) {
      emitHandEnded(io, roomId, result.data);
      if (!result.matchEnded) {
        setTimeout(() => {
          const newData = dealNextHand(roomId);
          if (newData) emitNewHand(io, roomId, newData);
        }, 3000);
      } else {
        emitMatchFinished(io, roomId, result.data);
      }
      return;
    }

    io.to(roomId).emit("turn:started", {
      currentPlayerId: result.data.hand!.currentPlayerId,
      currentSeatIndex: result.data.room.players.find(p => p.id === result.data.hand!.currentPlayerId)?.seatIndex ?? 0,
      tablePlay: result.data.hand!.tablePlay,
      controlPlayerId: result.data.hand!.controlPlayerId,
    });
  });

  socket.on("hand:pass", ({ roomId, playerId }: { roomId: string; playerId: string }) => {
    const data = getRoom(roomId);
    if (!data || !data.hand) { socket.emit("error:event", { code: "NO_HAND", message: "No active hand" }); return; }
    if (data.hand.currentPlayerId !== playerId) { socket.emit("play:rejected", { reason: "Not your turn" }); return; }
    if (!data.hand.tablePlay) { socket.emit("play:rejected", { reason: "Cannot pass when you lead" }); return; }

    const result = processPass(roomId, playerId);
    if (!result) return;

    io.to(roomId).emit("player:passed", {
      playerId, nextPlayerId: result.data.hand!.currentPlayerId,
      consecutivePasses: result.data.hand!.consecutivePasses,
    });

    if (result.trickReset) {
      io.to(roomId).emit("trick:reset", {
        controlPlayerId: result.data.hand!.currentPlayerId,
        currentPlayerId: result.data.hand!.currentPlayerId,
      });
    }

    io.to(roomId).emit("turn:started", {
      currentPlayerId: result.data.hand!.currentPlayerId,
      currentSeatIndex: result.data.room.players.find(p => p.id === result.data.hand!.currentPlayerId)?.seatIndex ?? 0,
      tablePlay: result.data.hand!.tablePlay,
      controlPlayerId: result.data.hand!.controlPlayerId,
    });
  });

  socket.on("player:reconnect", ({ roomId, playerId }: { roomId: string; playerId: string }) => {
    const data = getRoom(roomId);
    if (!data) { socket.emit("error:event", { code: "NO_ROOM", message: "Room not found" }); return; }

    const player = data.room.players.find(p => p.id === playerId);
    if (!player) { socket.emit("error:event", { code: "NO_PLAYER", message: "Player not found" }); return; }

    player.isConnected = true;
    const oldSocketId = data.playerIdToSocketId.get(playerId);
    if (oldSocketId) data.socketIdToPlayerId.delete(oldSocketId);
    data.socketIdToPlayerId.set(socket.id, playerId);
    data.playerIdToSocketId.set(playerId, socket.id);
    setRoom(roomId, data);

    socket.join(roomId);
    socket.emit("room:state", { room: data.room });

    if (data.hand && !data.hand.hasEnded) {
      const cardMap = getFullDeck(roomId);
      const cardIds = data.playerHands.get(playerId) || [];
      const cards = cardIds.map(id => cardMap.get(id)).filter(Boolean);
      socket.emit("hand:dealt", {
        handId: data.hand.id, yourCards: cards,
        startingPlayerId: data.hand.startingPlayerId,
        startingSeatIndex: data.room.players.find(p => p.id === data.hand!.startingPlayerId)?.seatIndex ?? 0,
      });
      socket.emit("turn:started", {
        currentPlayerId: data.hand.currentPlayerId,
        currentSeatIndex: data.room.players.find(p => p.id === data.hand!.currentPlayerId)?.seatIndex ?? 0,
        tablePlay: data.hand.tablePlay, controlPlayerId: data.hand.controlPlayerId,
      });
    }
  });

  socket.on("disconnect", () => {
    for (const [roomId, data] of getAllRooms()) {
      const playerId = data.socketIdToPlayerId.get(socket.id);
      if (playerId) {
        const player = data.room.players.find(p => p.id === playerId);
        if (player) {
          player.isConnected = false;
          setRoom(roomId, data);
          io.to(roomId).emit("room:state", { room: data.room });
        }
        data.socketIdToPlayerId.delete(socket.id);
        break;
      }
    }
  });
}

function emitHandEnded(io: Server, roomId: string, data: FullRoomData) {
  const remainingCounts = data.match!.activePlayerIds.map(pid => ({
    playerId: pid, remainingCards: data.playerHands.get(pid)?.length ?? 0,
  }));
  io.to(roomId).emit("hand:ended", {
    winnerPlayerId: data.hand!.winnerPlayerId,
    remainingCounts,
    gainedPenalty: data.scoreboard.map(e => ({
      playerId: e.playerId, addedScore: e.totalScore, totalScore: e.totalScore,
    })),
  });
  io.to(roomId).emit("scoreboard:updated", { scoreboard: data.scoreboard });
  for (const pid of (data.match!.eliminatedPlayerIds || [])) {
    const entry = data.scoreboard.find(e => e.playerId === pid);
    io.to(roomId).emit("player:eliminated", { playerId: pid, totalScore: entry?.totalScore ?? 0 });
  }
}

function emitMatchFinished(io: Server, roomId: string, data: FullRoomData) {
  io.to(roomId).emit("match:finished", {
    winnerPlayerId: data.match!.winnerPlayerId,
    finalScoreboard: data.scoreboard,
  });
}

function emitNewHand(io: Server, roomId: string, data: FullRoomData) {
  io.to(roomId).emit("match:started", { match: data.match, hand: data.hand });
  const fullDeck = data.fullDeck || [];
  const cardMap = new Map(fullDeck.map(c => [c.id, c]));
  for (const player of data.room.players.filter(p => !p.isEliminated)) {
    const socketId = data.playerIdToSocketId.get(player.id);
    if (!socketId) continue;
    const cardIds = data.playerHands.get(player.id) || [];
    const cards = cardIds.map(id => cardMap.get(id)).filter(Boolean);
    io.to(socketId).emit("hand:dealt", {
      handId: data.hand!.id, yourCards: cards,
      startingPlayerId: data.hand!.startingPlayerId,
      startingSeatIndex: data.room.players.find(p => p.id === data.hand!.startingPlayerId)?.seatIndex ?? 0,
    });
  }
  io.to(roomId).emit("turn:started", {
    currentPlayerId: data.hand!.currentPlayerId,
    currentSeatIndex: data.room.players.find(p => p.id === data.hand!.currentPlayerId)?.seatIndex ?? 0,
    tablePlay: null, controlPlayerId: null,
  });
}
