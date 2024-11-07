import WhatsappService from "@/whatsapp/service";
import type { RequestHandler } from "express";

export const list: RequestHandler = (req, res) => {
	res.status(200).json(WhatsappService.listSessions());
};

export const find: RequestHandler = (req, res) =>
	res.status(200).json({ message: "Session found" });

export const status: RequestHandler = (req, res) => {
	const session = WhatsappService.getSession(req.params.sessionId)!;
	res.status(200).json({ status: WhatsappService.getSessionStatus(session) });
};

export const qr: RequestHandler = (req, res) => {
	const qrBase64 = WhatsappService.getQr(req.params.sessionId);
	const base64Data = qrBase64.replace(/^data:image\/png;base64,/, "");
	const imgBuffer = Buffer.from(base64Data, "base64");

	res.writeHead(200, {
		"Content-Type": "image/png",
		"Content-Length": imgBuffer.length
	});
	res.end(imgBuffer);
};


export const add: RequestHandler = async (req, res) => {
	const { sessionId, readIncomingMessages, ...socketConfig } = req.body;

	if (WhatsappService.sessionExists(sessionId))
		return res.status(400).json({ error: "Session already exists" });

	// Menjalankan createSession di latar belakang
	setImmediate(() => {
		WhatsappService.createSessionAsync({ sessionId, readIncomingMessages, socketConfig });
	});

	// Mengirimkan respons segera tanpa menunggu createSession selesai
	res.status(200).json("ok");
};



export const addSSE: RequestHandler = async (req, res) => {
	const { sessionId } = req.params;
	res.writeHead(200, {
		"Content-Type": "text/event-stream",
		"Cache-Control": "no-cache",
		Connection: "keep-alive",
	});

	if (WhatsappService.sessionExists(sessionId)) {
		res.write(`data: ${JSON.stringify({ error: "Session already exists" })}\n\n`);
		res.end();
		return;
	}
	WhatsappService.createSession({ sessionId, res, SSE: true });
};

export const del: RequestHandler = async (req, res) => {
	await WhatsappService.deleteSession(req.params.sessionId);
	res.status(200).json({ message: "Session deleted" });
};
