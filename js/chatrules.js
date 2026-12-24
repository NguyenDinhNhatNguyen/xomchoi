// Pure chat rules shared by the room chat and the tests (CH7-CH8 in docs/wolf-rules.md).
export const CHANNELS = [['all', 'Cả làng'], ['wolf', 'Bầy Sói'], ['vamp', 'Ma cà rồng'], ['lovers', 'Tình nhân'], ['bros', 'Anh em'], ['spirit', 'Gọi hồn'], ['dead', 'Người đã chết']];
export const YES_NO = ['Có', 'Không']; // CH12: the only answers Con Ma may send
export const MAX_TEXT = 200;
export const openAccess = (uids, on) => ({ all: on ? [...uids] : [], wolf: [], dead: [] }); // CH7
// Everyone in the room, or null until the list has loaded (we are in it ourselves): writing an empty list would make Firebase drop every open chat.
export const roomAccess = (people, uid) => (people[uid]?.name ? openAccess(Object.keys(people).filter((u) => people[u]?.name), true) : null);
export const validVoice = (url) => typeof url === 'string' && url.length <= 100 && /^https:\/\/(discord\.gg|discord\.com\/invite)\/[A-Za-z0-9-]{1,40}$/.test(url); // CH8
