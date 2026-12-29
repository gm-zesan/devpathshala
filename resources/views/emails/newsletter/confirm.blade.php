<!DOCTYPE html>
<html lang="{{ $isEnglish ? 'en' : 'bn' }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $isEnglish ? 'Confirm subscription' : 'সাবস্ক্রিপশন নিশ্চিত করো' }}</title>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;color:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;padding:40px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;text-align:left;">
                    <tr>
                        <td style="padding-bottom:24px;border-bottom:1px solid #e4e4e7;">
                            <a href="{{ $homeUrl }}" style="text-decoration:none;color:#09090b;font-size:14px;font-weight:600;letter-spacing:-0.01em;">
                                <span style="display:inline-block;width:20px;height:20px;line-height:20px;text-align:center;background-color:#09090b;color:#ffffff;border-radius:4px;font-size:11px;font-weight:600;margin-right:8px;vertical-align:middle;">DP</span>
                                <span style="vertical-align:middle;">DevPathshala</span>
                            </a>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:28px 0;">
                            @if ($isEnglish)
                                <h1 style="margin:0 0 12px;font-size:20px;font-weight:600;letter-spacing:-0.02em;line-height:1.3;color:#09090b;">
                                    Confirm your subscription
                                </h1>
                                <p style="margin:0 0 24px;font-size:15px;line-height:1.7;color:#27272a;">
                                    Click the button below to confirm your DevPathshala newsletter subscription. This link expires in 48 hours.
                                </p>
                                <a href="{{ $confirmUrl }}" style="display:inline-block;background-color:#09090b;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;padding:10px 18px;border-radius:8px;">
                                    Confirm subscription
                                </a>
                            @else
                                <h1 style="margin:0 0 12px;font-size:20px;font-weight:600;letter-spacing:-0.02em;line-height:1.35;color:#09090b;">
                                    সাবস্ক্রিপশন নিশ্চিত করো
                                </h1>
                                <p style="margin:0 0 24px;font-size:15px;line-height:1.8;color:#27272a;">
                                    DevPathshala নিউজলেটার সাবস্ক্রিপশন নিশ্চিত করতে নিচের বাটনে ক্লিক করো। এই লিংকটি ৪৮ ঘণ্টা পর্যন্ত কার্যকর থাকবে।
                                </p>
                                <a href="{{ $confirmUrl }}" style="display:inline-block;background-color:#09090b;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;padding:10px 18px;border-radius:8px;">
                                    সাবস্ক্রিপশন নিশ্চিত করো
                                </a>
                            @endif
                        </td>
                    </tr>
                    <tr>
                        <td style="padding-top:20px;border-top:1px solid #e4e4e7;font-size:12px;line-height:1.6;color:#71717a;">
                            @if ($isEnglish)
                                If you didn't request this, you can safely ignore this email.
                            @else
                                তুমি এই অনুরোধ না করে থাকলে ইমেইলটি উপেক্ষা করতে পারো।
                            @endif
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
