import type { RequestHandler } from "express";
import { logger } from "@/utils";
import { makePhotoURLHandler } from "./misc";
import { prisma } from "@/config/database";
import WhatsappService from "@/whatsapp/service";

export const list: RequestHandler = async (req, res) => {
	try {
		const { sessionId } = req.params;
		const { cursor = undefined, limit = undefined, search = "" } = req.query;

// Validasi cursor agar minimal 1 jika ada, atau set default cursor jika kosong
		const currentCursor = cursor && Number(cursor) > 0 ? Number(cursor) : 1;

// Hitung total data tanpa limitasi
		const total = await prisma.contact.count({
			where: {
				id: { endsWith: "s.whatsapp.net" },
				sessionId,
				name: {
					not: "", // Filter agar nama tidak boleh kosong
				},
				OR: [
					{
						name: {
							contains: String(search),
						},
					},
					{
						verifiedName: {
							contains: String(search),
						},
					},
					{
						notify: {
							contains: String(search),
						},
					},
				],
			},
		});

// Cek apakah `cursor` atau `limit` kosong, jika kosong ambil semua data
		let contacts;
		if (!cursor || !limit) {
			// Jika cursor atau limit tidak ada, ambil semua data tanpa pagination
			contacts = await prisma.contact.findMany({
				where: {
					id: { endsWith: "s.whatsapp.net" },
					sessionId,
					name: {
						not: "", // Filter agar nama tidak boleh kosong
					},
					OR: [
						{
							name: {
								contains: String(search),
							},
						},
						{
							verifiedName: {
								contains: String(search),
							},
						},
						{
							notify: {
								contains: String(search),
							},
						},
					],
				},
			});
		} else {
			// Jika cursor dan limit ada, gunakan pagination
			contacts = await prisma.contact.findMany({
				take: Number(limit),
				skip: (currentCursor - 1) * Number(limit),
				where: {
					id: { endsWith: "s.whatsapp.net" },
					sessionId,
					name: {
						not: "", // Filter agar nama tidak boleh kosong
					},
					OR: [
						{
							name: {
								contains: String(search),
							},
						},
						{
							verifiedName: {
								contains: String(search),
							},
						},
						{
							notify: {
								contains: String(search),
							},
						},
					],
				},
			});
		}

		res.status(200).json({
			data: contacts,
			cursor: currentCursor,
			total: total, // Total keseluruhan data tanpa limit
		});

	} catch (e) {
		const message = "An error occured during contact list";
		logger.error(e, message);
		res.status(500).json({ error: message });
	}
};

export const listBlocked: RequestHandler = async (req, res) => {
	try {
		const session = WhatsappService.getSession(req.params.sessionId)!;
		const data = await session.fetchBlocklist();
		res.status(200).json(data);
	} catch (e) {
		const message = "An error occured during blocklist fetch";
		logger.error(e, message);
		res.status(500).json({ error: message });
	}
};

export const updateBlock: RequestHandler = async (req, res) => {
	try {
		const session = WhatsappService.getSession(req.params.sessionId)!;
		const { jid, action = "block" } = req.body;

		const exists = await WhatsappService.jidExists(session, jid);
		if (!exists) return res.status(400).json({ error: "Jid does not exists" });

		await session.updateBlockStatus(jid, action);
		res.status(200).json({ message: `Contact ${action}ed` });
	} catch (e) {
		const message = "An error occured during blocklist update";
		logger.error(e, message);
		res.status(500).json({ error: message });
	}
};

export const check: RequestHandler = async (req, res) => {
	try {
		const { sessionId, jid } = req.params;
		const session = WhatsappService.getSession(sessionId)!;

		const exists = await WhatsappService.jidExists(session, jid);
		res.status(200).json({ exists });
	} catch (e) {
		const message = "An error occured during jid check";
		logger.error(e, message);
		res.status(500).json({ error: message });
	}
};

export const photo = makePhotoURLHandler();
