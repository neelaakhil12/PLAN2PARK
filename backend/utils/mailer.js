const nodemailer = require('nodemailer');

const createTransporter = () => {
  const smtpPass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;
  const isSmtpConfigured =
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    smtpPass;

  if (isSmtpConfigured) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: smtpPass,
      },
    });
  }
  return null;
};

const sendVerificationEmail = async (email, otpCode) => {
  try {
    const transporter = createTransporter();

    if (!transporter) {
      console.log('----------------------------------------------------');
      console.log(`[EMAIL SEND SIMULATION] To: ${email}`);
      console.log(`[EMAIL SEND SIMULATION] Subject: PlanToPark Email Verification`);
      console.log(`[EMAIL SEND SIMULATION] Body: Your verification OTP is: ${otpCode}`);
      console.log('----------------------------------------------------');
      return true;
    }

    const mailOptions = {
      from: process.env.SMTP_FROM || `"PlanToPark" <${process.env.SMTP_USER || 'plantopark@gmail.com'}>`,
      to: email,
      subject: 'PlanToPark Email Verification Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 20px; border-radius: 8px;">
          <h2 style="color: #10b981; text-align: center;">Welcome to PlanToPark!</h2>
          <p>Thank you for registering on PlanToPark. Please verify your email address to continue.</p>
          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 15px; margin: 20px 0; text-align: center;">
            <p style="font-size: 14px; color: #64748b; margin-top: 0;">Your Verification OTP Code</p>
            <h1 style="font-size: 32px; font-weight: bold; color: #0f172a; letter-spacing: 4px; margin: 5px 0;">${otpCode}</h1>
          </div>
          <p>This verification code is valid for 30 minutes. If you did not request this, you can safely ignore this email.</p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 11px; color: #94a3b8; text-align: center;">PlanToPark Parking Solutions &copy; 2026</p>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Verification email successfully sent to ${email}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('Error sending verification email via Nodemailer:', error.message);
    return false;
  }
};

const sendPasswordResetEmail = async (email, otpCode, resetToken) => {
  try {
    const transporter = createTransporter();
    const webResetUrl = `http://localhost:5173/reset-password?email=${encodeURIComponent(email)}&code=${otpCode}`;

    if (!transporter) {
      console.log('----------------------------------------------------');
      console.log(`[PASSWORD RESET SIMULATION] To: ${email}`);
      console.log(`[PASSWORD RESET SIMULATION] OTP Code: ${otpCode}`);
      console.log(`[PASSWORD RESET SIMULATION] Reset Link: ${webResetUrl}`);
      console.log('----------------------------------------------------');
      return true;
    }

    const mailOptions = {
      from: process.env.SMTP_FROM || `"PlanToPark" <${process.env.SMTP_USER || 'plantopark@gmail.com'}>`,
      to: email,
      subject: 'PlanToPark Password Reset Code & Link',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 24px; border-radius: 12px; background-color: #ffffff;">
          <h2 style="color: #059669; text-align: center; margin-bottom: 8px;">PlanToPark Account Recovery</h2>
          <p style="color: #475569; font-size: 15px; text-align: center;">We received a request to reset the password for your PlanToPark account (<b>${email}</b>).</p>
          
          <div style="background-color: #f1f5f9; border: 1.5px dashed #059669; border-radius: 10px; padding: 20px; margin: 24px 0; text-align: center;">
            <p style="font-size: 13px; color: #64748b; font-weight: bold; text-transform: uppercase; margin-top: 0; letter-spacing: 1px;">Your 6-Digit Password Reset Code</p>
            <h1 style="font-size: 36px; font-weight: 800; color: #0f172a; letter-spacing: 6px; margin: 10px 0;">${otpCode}</h1>
            <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">Enter this code on your mobile app (Owner or Seeker app) to set a new password.</p>
          </div>

          <div style="text-align: center; margin: 28px 0;">
            <a href="${webResetUrl}" style="background-color: #059669; color: #ffffff; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(5,150,105,0.25);">Reset Password via Website</a>
          </div>

          <p style="font-size: 13px; color: #64748b;">This reset code and link will expire in <b>15 minutes</b>. If you did not request a password reset, please ignore this email.</p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="font-size: 12px; color: #94a3b8; text-align: center;">PlanToPark Parking Solutions &copy; 2026 | plantopark@gmail.com</p>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Password reset email successfully sent to ${email}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('Error sending password reset email via Nodemailer:', error.message);
    return false;
  }
};

const getAdminNotificationRecipient = () => {
  return process.env.ADMIN_EMAIL || process.env.SMTP_USER || 'plantopark@gmail.com';
};

const formatIST = (dateVal = new Date()) => {
  try {
    return new Date(dateVal).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }) + ' IST';
  } catch (e) {
    return new Date(dateVal).toISOString();
  }
};

const sendAdminNewUserEmail = async (user, methodLabel = 'Email & Password') => {
  try {
    const adminEmail = getAdminNotificationRecipient();
    const transporter = createTransporter();
    const roleLabel =
      user.role === 'owner'
        ? user.accountCategory === 'vehicle_storage_owner'
          ? 'Vehicle Storage Landowner (1+ Acre)'
          : 'Parking Space Owner'
        : user.accountCategory === 'bank_finance_seeker'
        ? 'Bank / Auto Finance Seeker'
        : 'Parking Seeker';

    if (!transporter) {
      console.log('----------------------------------------------------');
      console.log(`[ADMIN NEW USER EMAIL SIMULATION] To: ${adminEmail}`);
      console.log(`Subject: Newly Registered ${roleLabel}: ${user.name} (${user.uniqueId || ''})`);
      console.log(`Details: email=${user.email}, contact=${user.contact || 'N/A'}, address=${user.address || 'N/A'}`);
      console.log('----------------------------------------------------');
      return true;
    }

    const extraRows = [
      user.address ? `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Address</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${user.address}</td></tr>` : '',
      user.organizationName ? `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Organization</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${user.organizationName}</td></tr>` : '',
      user.landAcres > 0 ? `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Land Area</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${user.landAcres} Acres</td></tr>` : '',
      user.fencingType ? `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Fencing / Security</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${user.fencingType}${user.hasSecurityGuards ? ' (24/7 Guards)' : ''}</td></tr>` : '',
    ].filter(Boolean).join('');

    const mailOptions = {
      from: process.env.SMTP_FROM || `"PlanToPark" <${process.env.SMTP_USER || 'plantopark@gmail.com'}>`,
      to: adminEmail,
      subject: `🆕 Newly Registered ${roleLabel}: ${user.name} (${user.uniqueId || 'New User'})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 24px; border-radius: 14px; background-color: #ffffff;">
          <div style="background: linear-gradient(135deg, #0f172a, #1e293b); padding: 18px 22px; border-radius: 10px; color: #ffffff; margin-bottom: 20px;">
            <p style="margin: 0; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #34d399; font-weight: bold;">PlanToPark Admin Alert</p>
            <h2 style="margin: 6px 0 0 0; font-size: 20px;">🆕 Newly Registered User</h2>
          </div>

          <p style="color: #334155; font-size: 14px; margin-bottom: 16px;">
            A new <strong>${roleLabel}</strong> has just registered on PlanToPark:
          </p>

          <table style="width: 100%; border-collapse: collapse; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; font-size: 13.5px;">
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;width:36%;">Full Name</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:bold;">${user.name || 'N/A'}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Unique ID</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#059669;font-weight:bold;">${user.uniqueId || 'N/A'}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Role / Type</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${roleLabel}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Mobile Number</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:bold;">${user.contact || 'Not Provided'}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Email Address</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${user.email}</td></tr>
            ${extraRows}
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Signup Method</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${methodLabel}</td></tr>
            <tr><td style="padding:8px 12px;color:#64748b;font-weight:bold;">Registered At</td><td style="padding:8px 12px;color:#0f172a;">${formatIST(user.createdAt || new Date())}</td></tr>
          </table>

          <div style="text-align: center; margin-top: 24px;">
            <a href="https://plantopark.com/admin/registrations" style="background-color: #10b981; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">View in Admin Panel →</a>
          </div>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 22px 0;" />
          <p style="font-size: 11px; color: #94a3b8; text-align: center;">PlanToPark Automated Admin Notification System &copy; 2026</p>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[Admin Alert] New user email sent to ${adminEmail}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('[Admin Alert] Error sending new user email:', error.message);
    return false;
  }
};

const sendAdminNewSpaceEmail = async (space, owner) => {
  try {
    const adminEmail = getAdminNotificationRecipient();
    const transporter = createTransporter();

    if (!transporter) {
      console.log('----------------------------------------------------');
      console.log(`[ADMIN NEW SPOT EMAIL SIMULATION] To: ${adminEmail}`);
      console.log(`Subject: New Parking Spot Created: ${space.title || space.address}`);
      console.log('----------------------------------------------------');
      return true;
    }

    const isYard = space.spaceCategory === 'commercial_vehicle_storage';
    const mailOptions = {
      from: process.env.SMTP_FROM || `"PlanToPark" <${process.env.SMTP_USER || 'plantopark@gmail.com'}>`,
      to: adminEmail,
      subject: `🅿️ New Parking Spot Created: ${space.title || space.address} (${space.city || 'Hyderabad'})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 24px; border-radius: 14px; background-color: #ffffff;">
          <div style="background: linear-gradient(135deg, #1e1b4b, #312e81); padding: 18px 22px; border-radius: 10px; color: #ffffff; margin-bottom: 20px;">
            <p style="margin: 0; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #fbbf24; font-weight: bold;">PlanToPark Admin Alert</p>
            <h2 style="margin: 6px 0 0 0; font-size: 20px;">🅿️ New Parking Spot Listed</h2>
          </div>

          <table style="width: 100%; border-collapse: collapse; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; font-size: 13.5px;">
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;width:36%;">Spot Title</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:bold;">${space.title || 'N/A'}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Category</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${isYard ? '🏢 Commercial Vehicle Storage Yard' : '🅿️ Standard Parking Spot'}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Address</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${space.address || space.location || 'N/A'}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">City &amp; Pincode</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${space.city || 'Hyderabad'} ${space.pincode ? `- ${space.pincode}` : ''}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Owner Name</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:bold;">${owner?.name || 'Owner'} (${owner?.uniqueId || ''})</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Owner Mobile</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${owner?.contact || 'N/A'}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Owner Email</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${owner?.email || 'N/A'}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Capacity &amp; Rate</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#059669;font-weight:bold;">${space.totalSlots || 5} Spots | ${isYard ? `₹${space.monthlyStorageRate || 1500}/car/mo` : `₹${space.pricePerHour || 50}/hr`}</td></tr>
            <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:bold;">Google Maps</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;"><a href="${space.googleMapsLink || '#'}" target="_blank">Open Location Link</a></td></tr>
            <tr><td style="padding:8px 12px;color:#64748b;font-weight:bold;">Created At</td><td style="padding:8px 12px;color:#0f172a;">${formatIST(space.createdAt || new Date())}</td></tr>
          </table>

          <div style="text-align: center; margin-top: 24px;">
            <a href="https://plantopark.com/admin/registrations" style="background-color: #f59e0b; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">View in Admin Panel →</a>
          </div>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 22px 0;" />
          <p style="font-size: 11px; color: #94a3b8; text-align: center;">PlanToPark Automated Admin Notification System &copy; 2026</p>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[Admin Alert] New parking spot email sent to ${adminEmail}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('[Admin Alert] Error sending new spot email:', error.message);
    return false;
  }
};

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendAdminNewUserEmail,
  sendAdminNewSpaceEmail,
};
