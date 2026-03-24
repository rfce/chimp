import { SMTPServer } from "smtp-server";
import { simpleParser } from "mailparser";
import fs from "fs";
import path from "path";

const server = new SMTPServer({
  // Allow unauthenticated inbound mail (like real SMTP servers)
  authOptional: true,

  // Optional: disable STARTTLS if you don't have certs yet
  disabledCommands: ["AUTH"],

  // Validate sender
  onMailFrom(address, session, callback) {
    console.log("MAIL FROM:", address.address);
    callback(); // accept all senders
  },

  // Validate recipient
  onRcptTo(address, session, callback) {
    console.log("RCPT TO:", address.address);

    // Example: only allow your domain
    if (!address.address.endsWith("@trackpixels.online")) {
      return callback(new Error("Relay denied"));
    }

    callback(); // accept
  },

  // Handle email data
  onData(stream, session, callback) {
    simpleParser(stream)
      .then((parsed) => {
        console.log("---- NEW EMAIL ----");
        console.log("From:", parsed.from?.text);
        console.log("To:", parsed.to?.text);
        console.log("Subject:", parsed.subject);
        console.log("Text:", parsed.text);

        // 🔥 Example: extract userId from email like user123@trackpixels.online
        const recipient = parsed.to?.value?.[0]?.address || "";
        const userId = recipient.split("@")[0];

        console.log("User ID:", userId);

        // 💾 Save raw email (optional)
        const filePath = path.join(
          "./emails",
          `${Date.now()}-${userId}.txt`
        );

        fs.mkdirSync("./emails", { recursive: true });
        fs.writeFileSync(filePath, parsed.text || "");

        console.log("Saved to:", filePath);
      })
      .catch((err) => {
        console.error("Parse error:", err);
      });

    callback();
  },

  // Optional logging
  onConnect(session, callback) {
    console.log("Client connected:", session.remoteAddress);
    callback();
  },

  onClose(session) {
    console.log("Connection closed");
  },
});

// 🚨 MUST be port 25 for real email delivery
server.listen(25, "0.0.0.0", () => {
  console.log("SMTP Server listening on port 25");
});
