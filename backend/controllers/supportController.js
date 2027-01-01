import crypto from 'node:crypto';
import mongoose from 'mongoose';
import SupportTicket from '../models/SupportTicket.js';

const VALID_CATEGORIES = new Set([
  'bug',
  'feature_request',
  'feedback',
  'account',
  'other',
]);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_MESSAGE_CHARS = 2000;

function generateTicketId() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `RR-${year}-${suffix}`;
}

export async function createSupportTicket(req, res) {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const category = String(req.body?.category || 'bug').trim();
  const message = String(req.body?.message || '').trim();

  if (name.length < 2) {
    return res.status(400).json({ error: 'Please enter your name.' });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  if (!VALID_CATEGORIES.has(category)) {
    return res.status(400).json({
      error: 'Invalid category. Choose bug, feature_request, feedback, account, or other.',
    });
  }

  if (message.length < 10) {
    return res.status(400).json({
      error: 'Please describe your issue or feedback in at least 10 characters.',
    });
  }

  if (message.length > MAX_MESSAGE_CHARS) {
    return res.status(400).json({
      error: `Message must be under ${MAX_MESSAGE_CHARS} characters.`,
    });
  }

  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database is temporarily unavailable. Please try again in a moment.',
    });
  }

  const ticket = await SupportTicket.create({
    ticketId: generateTicketId(),
    name,
    email,
    category,
    message,
  });

  return res.status(201).json({
    ticketId: ticket.ticketId,
    status: ticket.status,
    category: ticket.category,
    createdAt: ticket.createdAt,
    message: 'Thanks! Your support request has been saved.',
  });
}
