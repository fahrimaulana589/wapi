import type { EventsType } from "@/types/websocket";
import type { SocketServer } from "../server/websocket-server";
import env from "@/config/env";
import axios from "axios";
import * as console from "console";

let socketServer: SocketServer | null = null;
export function initializeSocketEmitter(server: SocketServer) {
	socketServer = server;
}

export function emitEvent(
	event: EventsType,
	sessionId: string,
	data?: unknown,
	status: "success" | "error" = "success",
	message?: string,
) {
	// Parsing ALLOW_EVENT dari .env dan ubah jadi array
	const allowedEvents = process.env.ALLOW_EVENT ? process.env.ALLOW_EVENT.split(',') : [];

// Fungsi untuk mengecek apakah event diizinkan
	function isEventAllowed(event) {
		// Jika ALLOW_EVENT kosong, izinkan semua event
		if (allowedEvents.length === 0) {
			return true;
		}
		// Jika ALLOW_EVENT ada isinya, cek apakah event ada dalam daftar
		return allowedEvents.includes(event);
	}

// Cek apakah ENABLE_WEBHOOK diaktifkan dan event ada di ALLOW_EVENT atau semua diizinkan
	if (process.env.ENABLE_WEBHOOK && isEventAllowed(event)) {
		console.log("event aktif");
		sendWebhook(event, sessionId, data, status, message);
	} else {
		console.log(`Event ${event} tidak diizinkan atau webhook tidak diaktifkan.`);
	}

	if (!socketServer) {
		console.error("Socket server not initialized. Call initializeSocketEmitter first.");
		return;
	}
	socketServer.emitEvent(event, sessionId, { status, message, data });
}

export async function sendWebhook(
	event: EventsType,
	sessionId: string,
	data?: unknown,
	status: "success" | "error" = "success",
	message?: string,
) {
	try {
		await axios.post(env.URL_WEBHOOK, {
			sessionId,
			event,
			data,
			status,
			message,
		});
	} catch (e) {
		console.error("Error sending webhook", e);
	}
}
