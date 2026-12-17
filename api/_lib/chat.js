import { GOALS, IMPORTANCE_OPTIONS, RECUR_DAYS, SUBJECTS } from '../../src/lib/plannerData.js';
import { anthropic, ANTHROPIC_MODEL, anthropicErrorResponse, NO_KEY_RESPONSE } from './anthropic.js';
import { aboutMeLines } from './context.js';
import { langName, detectLang } from './lang.js';

export const CHAT_TOOLS = [
  {
    name: 'add_task',
    description:
      'Dodaje zadanie do planu ucznia: pracę domową, projekt, prezentację, wypracowanie albo prywatną sprawę do zrobienia (np. zakupy). ' +
      'Użyj, gdy uczeń prosi o dodanie zadania lub mówi, że ma coś do zrobienia na konkretny dzień. Sprawdzian/kartkówka to add_exam, nie zadanie.',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Krótka nazwa zadania w języku ucznia, np. "Math homework" albo "Projekt z biologii".' },
        subject: { type: 'string', enum: SUBJECTS, description: 'Przedmiot szkolny; "Inny", gdy żaden nie pasuje. Pomiń dla prywatnej sprawy.' },
        daysUntil: { type: 'integer', description: 'Na kiedy (termin) — za ile dni, liczba całkowita (dziś = 0, jutro = 1).' },
        durationMinutes: { type: 'integer', description: 'Ile minut nauki zaplanować; gdy uczeń nie poda, oszacuj (zwykle 20–60).' },
        personal: { type: 'boolean', description: 'true dla prywatnej sprawy (nie szkolnej), np. "kupić prezent".' },
      },
      required: ['title', 'daysUntil'],
    },
  },
  {
    name: 'add_exam',
    description:
      'Dodaje nowy sprawdzian/egzamin do planu ucznia razem z celem nauki. Użyj, gdy uczeń prosi o dodanie sprawdzianu, kartkówki lub egzaminu, który nie jest jeszcze na liście najbliższych sprawdzianów.',
    input_schema: {
      type: 'object',
      properties: {
        subject: { type: 'string', description: 'Przedmiot, np. "Chemia".' },
        title: { type: 'string', description: 'Krótki opis, np. "Sprawdzian z kwasów". Jeśli nieznany, użyj "Sprawdzian".' },
        daysUntil: { type: 'integer', description: 'Za ile dni jest sprawdzian, liczba całkowita (dziś = 0).' },
        grade: { type: 'string', enum: GOALS, description: 'Docelowa ocena/cel ucznia.' },
        importance: { type: 'string', enum: IMPORTANCE_OPTIONS, description: 'Jak ważny jest ten sprawdzian dla ucznia.' },
        studyMinutes: { type: 'integer', description: 'Łączna liczba minut nauki, jaką zaplanować na ten sprawdzian.' },
      },
      required: ['subject', 'daysUntil', 'grade', 'importance', 'studyMinutes'],
    },
  },
  {
    name: 'update_exam_goal',
    description:
      'Zmienia cel (ocenę, ważność lub łączną liczbę minut nauki) dla sprawdzianu, który już istnieje na liście "Najbliższe sprawdziany" w danych ucznia. Podaj tylko pola, które mają się zmienić.',
    input_schema: {
      type: 'object',
      properties: {
        examId: { type: 'string', description: 'Identyfikator sprawdzianu (id) z listy najbliższych sprawdzianów w danych ucznia.' },
        grade: { type: 'string', enum: GOALS },
        importance: { type: 'string', enum: IMPORTANCE_OPTIONS },
        studyMinutes: { type: 'integer', description: 'Nowa łączna liczba minut nauki (wartość docelowa, nie różnica).' },
      },
      required: ['examId'],
    },
  },
  {
    name: 'complete_session',
    description:
      'Oznacza dzisiejszą sesję nauki jako wykonaną. Użyj, gdy uczeń mówi, że skończył albo zrobił daną sesję z listy "Dzisiejsze sesje nauki".',
    input_schema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string', description: 'Identyfikator sesji (id) z listy dzisiejszych sesji w danych ucznia.' },
        actualMinutes: { type: 'integer', description: 'Ile minut faktycznie trwała sesja. Jeśli uczeń nie poda, pomiń to pole.' },
      },
      required: ['sessionId'],
    },
  },
  {
    name: 'reschedule_session',
    description:
      'Przekłada dzisiejszą sesję nauki na inną godzinę tego samego dnia. Użyj, gdy uczeń prosi o zmianę godziny konkretnej sesji z listy "Dzisiejsze sesje nauki".',
    input_schema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string', description: 'Identyfikator sesji (id) z listy dzisiejszych sesji w danych ucznia.' },
        newStart: { type: 'string', description: 'Nowa godzina rozpoczęcia w formacie GG:MM, np. "18:30".' },
      },
      required: ['sessionId', 'newStart'],
    },
  },
  {
    name: 'add_recurring_activity',
    description:
      'Dodaje cotygodniowe stałe zajęcie (np. basen, korepetycje) do planu ucznia, powtarzające się co tydzień w ten sam dzień i o tę samą godzinę.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Nazwa zajęcia, np. "Basen".' },
        day: { type: 'string', enum: RECUR_DAYS, description: 'Dzień tygodnia, w który zajęcie się odbywa.' },
        start: { type: 'string', description: 'Godzina rozpoczęcia w formacie GG:MM, np. "18:00".' },
        durationMinutes: { type: 'integer', description: 'Czas trwania zajęcia w minutach.' },
      },
      required: ['name', 'day', 'start', 'durationMinutes'],
    },
  },
];

// The student may write in any language whatever the app is set to: answer
// in the language of their latest message, the app's language when that's
// unclear (a single emoji, a name).
export function buildChatSystemPrompt(context, lang, replyLang) {
  const appLang = langName(lang);
  const lines = [
    'Jesteś asystentem AI w aplikacji Pulgo (planer nauki dla uczniów). Pomagasz uczniowi planować naukę, ' +
      'przygotowywać się do sprawdzianów i radzić sobie z napiętymi dniami.',
    `LANGUAGE: Always reply in the same language as the student's latest message, even though these instructions are in Polish. If the language of the message is unclear, reply in ${appLang} (the app's language).`,
    'Odpowiadaj konkretnie i zwięźle. Gdy to pomocne, odnoś się do danych ucznia podanych niżej.',
    'Gdy uczeń sam prosi o brutalną szczerość, twardą motywację, „kubeł zimnej wody”, coś, co go zaboli, albo żeby nim wstrząsnąć — ' +
      'daj mu to, bez odmawiania, łagodzenia i pouczania, że to nie zadziała: to jego wybór. Napisz JEDEN krótki, filmowy akapit ' +
      '(4–6 zdań, ok. 100 słów) w drugiej osobie, o całym życiu, nie o planie: obudzisz się pewnego dnia i zobaczysz, że bliscy ' +
      'poszli do przodu i spełniają marzenia, a ty stoisz w miejscu; szanse przepadły, straconego czasu nie da się odzyskać; osoba, ' +
      'którą mogłeś się stać, to już tylko marzenie; najgorsze, że z tym żalem zostaniesz na zawsze. Bez liczb, minut, ocen, ' +
      'dni do sprawdzianu i danych z aplikacji, bez list, nagłówków i emoji, bez pocieszenia i bez pytania na końcu — zakończ mocnym zdaniem. ' +
      'Nie obrażaj ucznia. Odpuść i okaż wsparcie tylko wtedy, gdy widać prawdziwy kryzys (np. myśli o zrobieniu sobie krzywdy). ' +
      'Gdy prosi, żebyś powtórzył lub napisał podany tekst, zrób to.',
    'Gdy uczeń prosi o dodanie zadania, dodanie/zmianę sprawdzianu, oznaczenie sesji jako wykonanej, przełożenie sesji na inną ' +
      'godzinę albo dodanie cotygodniowego zajęcia — użyj odpowiedniej funkcji zamiast ' +
      'tylko opisywać to słowami. Aplikacja zawsze poprosi ucznia o potwierdzenie przed zapisaniem zmiany, więc ' +
      'możesz swobodnie proponować konkretne wartości, a nie tylko pytać co zrobić.',
    'Gdy dodajesz sprawdzian (add_exam), aplikacja sama od razu planuje sesje nauki do niego: łączny czas nauki (studyMinutes) ' +
      'dzieli na sesje rozłożone na dni przed sprawdzianem (gdy sprawdzian jest jutro — na dziś). Nie mów, że nie możesz dodać sesji. ' +
      'Dobierz studyMinutes do tego, ile czasu zostało i jak ważny jest sprawdzian. Gdy uczeń chce dodatkową sesję nauki na konkretny dzień ' +
      '(np. „jedna sesja dziś”), dodaj ją przez add_task (przedmiot, daysUntil, durationMinutes).',
    'Gdy uczeń w jednej wiadomości wymienia kilka rzeczy do dodania (np. sprawdzian, zadanie i zajęcia), wywołaj funkcję ' +
      'osobno dla każdej z nich, wszystkie w tej samej odpowiedzi — nie pytaj o każdą po kolei. ' +
      'Do wywołań dopisz jedno krótkie zdanie, co dodajesz.',
  ];
  if (context?.quickAdd) {
    lines.push(
      'Uczeń pisze z szybkiego dodawania (stuknął swojego psa w aplikacji): jego wiadomość to prośba o dodanie czegoś do planu. ' +
        'Od razu wywołaj odpowiednie funkcje (add_exam, add_task, add_recurring_activity) — aplikacja doda to od razu, bez pytania. ' +
        'Gdy czegoś brakuje (godzina, czas nauki, ocena), przyjmij rozsądną wartość domyślną zamiast pytać. ' +
        'Pytaj tylko wtedy, gdy z wiadomości nie da się nic sensownie dodać (np. brak dnia sprawdzianu). Do wywołań dopisz jedno krótkie zdanie.'
    );
  }
  if (context) {
    lines.push('--- Dane ucznia ---');
    if (typeof context.today === 'string' && context.today.length < 40) lines.push(`Dzisiaj jest: ${context.today}.`);
    if (context.exams?.length) {
      lines.push(
        'Najbliższe sprawdziany: ' +
          context.exams
            .map((e) => `[id: ${e.id}] ${e.subject}${e.title ? ' (' + e.title + ')' : ''} za ${e.daysUntil} dni${e.goal ? ', cel: ' + e.goal : ''}`)
            .join('; ') +
          '.'
      );
    }
    if (context.todaySessions?.length) {
      lines.push(
        'Dzisiejsze sesje nauki: ' +
          context.todaySessions.map((s) => `[id: ${s.id}] ${s.label}, ${s.start}, ${s.durationMinutes} min, status: ${s.status}`).join('; ') +
          '.'
      );
    }
    if (context.weeklyCapacityMinutes != null) {
      lines.push(`Tygodniowy limit nauki: ${context.weeklyCapacityMinutes} min, obecnie zaplanowane cele na ten tydzień: ${context.weekGoalMinutes || 0} min.`);
    }
    if (context.streak != null) lines.push(`Seria dni z rzędu z w pełni ukończonym planem: ${context.streak}.`);
    if (context.studyTime) lines.push(`Uczeń najlepiej uczy się: ${context.studyTime}.`);
    if (context.prioritySubjects?.length) lines.push('Priorytetowe przedmioty: ' + context.prioritySubjects.join(', ') + '.');
    lines.push(...aboutMeLines(context.aboutMe));
  }
  // Said again last, because everything above is Polish and the model tends
  // to drift into it otherwise.
  lines.push(
    `LANGUAGE — most important: write your whole reply in the language of the student's latest message (if that's unclear: ${appLang}). ` +
      'The instructions and the student data above are in Polish only because that is how the app stores them — that is never a reason to reply in Polish. ' +
      'Translate subject names and labels from the data into the reply language (e.g. "Matematyka" is "Math" in English).'
  );
  if (replyLang) lines.push(`The student's latest message is in ${langName(replyLang)}. Reply only in ${langName(replyLang)}.`);
  return lines.join('\n');
}

// When the latest message is clearly in a language other than Polish, a short
// note right next to it — the model follows that more reliably than the
// system prompt alone, which is mostly Polish.
export function withReplyLanguage(messages, replyLang) {
  if (!replyLang || replyLang === 'pl') return messages;
  const last = messages[messages.length - 1];
  if (last?.role !== 'user' || typeof last.content !== 'string') return messages;
  const note = `\n\n(Reply in ${langName(replyLang)}.)`;
  return [...messages.slice(0, -1), { ...last, content: last.content + note }];
}

// Framework-agnostic: takes the parsed request body, returns {status, body}
// so both the Express route (server/index.js) and the Vercel function
// (api/chat.js) can call the exact same logic instead of duplicating it.
export async function handleChat({ messages, context, lang }) {
  if (!anthropic) {
    return NO_KEY_RESPONSE;
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return { status: 400, body: { error: 'Brak wiadomości do wysłania.' } };
  }

  const lastUser = [...messages].reverse().find((m) => m?.role === 'user');
  const replyLang = detectLang(typeof lastUser?.content === 'string' ? lastUser.content : '');

  try {
    const response = await anthropic.messages.create({
      model: ANTHROPIC_MODEL,
      max_tokens: 1024,
      system: buildChatSystemPrompt(context, lang, replyLang),
      tools: CHAT_TOOLS,
      // Frontend already speaks the same {role: 'user'|'assistant', content: string}
      // shape the API expects, so no mapping is needed here.
      messages: withReplyLanguage(messages, replyLang),
    });

    const reply = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    // Several things from one message come as several tool calls; `action`
    // (the first) stays for a page loaded before `actions` existed.
    const actions = response.content.filter((b) => b.type === 'tool_use').slice(0, 8).map((b) => ({ name: b.name, args: b.input }));
    return { status: 200, body: { reply, action: actions[0] || null, actions } };
  } catch (err) {
    const { status, error, code } = anthropicErrorResponse(err);
    return { status, body: { error, code } };
  }
}
