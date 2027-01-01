const manila = 'Asia/Manila';

export const formatDay = (value: Date | string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: manila, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(value));

export const manilaDate = (value: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: manila }).format(value);

export const formatTime = (value: Date | string) =>
  new Intl.DateTimeFormat('en-PH', { timeZone: manila, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(value));
