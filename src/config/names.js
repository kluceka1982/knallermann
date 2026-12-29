/** Names are short, like the initials on an arcade machine: up to four letters. */
export const NAME_LENGTH = 4;

export const cleanName = (name) => String(name ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, NAME_LENGTH);
