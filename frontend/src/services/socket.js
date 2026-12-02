import { io } from "socket.io-client";
import API_URL from "./api";

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    const socketBase = API_URL.startsWith("/") ? window.location.origin : API_URL;
    socketInstance = io(socketBase, {
      autoConnect: true,
      auth: {
        token: localStorage.getItem("token") || undefined,
      },
    });
  }
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
