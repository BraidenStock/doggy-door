import 'dotenv/config';
import twilio from 'twilio';

// Not exported: the client and credentials stay internal (encapsulation)
const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

export async function sendSMS(message = 'sms_internal_alerts', to = process.env.MY_PHONE_NUMBER) {
    const result = await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to
    });

    console.log('SMS submitted:', result.sid);
    return result.sid;
}