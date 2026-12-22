const { z } = require("zod");
const settings = require("./settings.service");
const { sendEmail } = require("../../config/email");

const input = z.object({
  name: z.string().trim().min(1).max(100).regex(/^[^\r\n]+$/),
  email: z.string().trim().max(254).email(),
  phone: z.string().trim().max(30).regex(/^[0-9+(). -]*$/).optional(),
  comment: z.string().trim().min(1).max(4000)
}).strict();

// Per-process throttle for this public endpoint. Drop expired entries on access.
const attempts = new Map();
function limited(ip) {
  const now = Date.now();
  for (const [key, entry] of attempts) {
    if (entry.until <= now) attempts.delete(key);
  }
  const entry = attempts.get(ip) || { count: 0, until: now + 600000 };
  if (entry.count >= 5 || attempts.size >= 10000) return true;
  entry.count++;
  attempts.set(ip, entry);
  return false;
}

module.exports = async function contact(req, res) {
  const result = input.safeParse(req.body);
  if (!result.success) return res.status(400).json({ success: false, message: "Invalid contact details." });
  if (limited(req.ip)) return res.status(429).json({ success: false, message: "Please try again later." });
  const { name, email, phone, comment } = result.data;
  try {
    const general = await settings.getSetting("site.general");
    const address = z.string().trim().email().safeParse(general?.value?.email);
    if (!address.success || address.data.toLowerCase() === "este.estd@gmail.com") {
      return res.status(503).json({ success: false, message: "Contact email is unavailable." });
    }
    const delivery = await sendEmail({
      fromName: "Mariet LaReine",
      to: address.data,
      replyTo: email,
      subject: "Mariet LaReine website enquiry",
      text: [`Name: ${name}`, `Email: ${email}`, `Phone: ${phone || "Not provided"}`, "", comment].join("\n")
    });
    if (!delivery?.accepted?.length) throw new Error("Recipient rejected");
    return res.json({ success: true });
  } catch {
    return res.status(503).json({ success: false, message: "Unable to send message." });
  }
};
