const manila = 'Asia/Manila';

export const formatDay = (value: Date | string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: manila, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(value));

// Building a formatter is slow and the reminder job asks for dates many times, so it is built once.
const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: manila });
export const manilaDate = (value: Date) => isoDay.format(value);

export const formatTime = (value: Date | string) =>
  new Intl.DateTimeFormat('en-PH', { timeZone: manila, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(value));
