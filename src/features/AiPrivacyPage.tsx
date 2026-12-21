import type { ReactNode } from 'react';
import { PlatformLogo } from '@/shared/components/PlatformLogo';

const LINK = 'font-semibold text-brand-700 underline';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-display text-xl font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

/** Public, so a parent can read it before they agree. Keep it in step with what the app really does. */
export default function AiPrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-7 px-5 py-10 text-base leading-relaxed text-slate-800">
      <PlatformLogo className="h-8 w-auto" />
      <header className="space-y-2">
        <h1 className="font-display text-[34px] leading-tight font-bold tracking-[-0.03em] text-slate-900">The AI helper and your privacy</h1>
        <p className="text-slate-600">For students, parents and schools. Last changed on 20 December 2026.</p>
      </header>

      <Section title="What it is">
        <p>
          Students can ask questions about their school subjects. The answers are written by Claude, an AI made by Anthropic. They are not written by a person, and they can be wrong. Teachers’ notes are used
          first when the school has added them.
        </p>
      </Section>

      <Section title="Who can use it">
        <p>Only students whose parent or guardian has agreed. A parent can agree in their own login, or sign a form at school. The student also reads a short notice before the first question.</p>
        <p>A parent can stop it at any time. The student’s saved AI chats are then deleted.</p>
      </Section>

      <Section title="What is sent to the AI">
        <ul className="list-disc space-y-1 pl-5">
          <li>The question, and the last few questions and answers in the same subject</li>
          <li>The class and the subject</li>
          <li>Parts of the teacher’s notes that match the question</li>
          <li>A short instruction on how to explain, which depends on the student’s recent marks</li>
        </ul>
        <p>
          We do not add the student’s name, contact details or marks. If a student types personal details into a question, those are sent too, so we ask them not to. Anthropic handles what it receives under its{' '}
          <a href="https://www.anthropic.com/legal/commercial-terms" className={LINK} rel="noopener noreferrer" target="_blank">
            commercial terms
          </a>
          . This can happen outside India.
        </p>
      </Section>

      <Section title="What the school keeps and sees">
        <ul className="list-disc space-y-1 pl-5">
          <li>The chats, so that the student can read them again</li>
          <li>How many questions were asked, and on which chapters. Teachers see this, but not the chats.</li>
          <li>Messages that suggest danger, and answers that a student reports. The school admin sees them, and in most cases the class teacher.</li>
          <li>Questions that the student chooses to send to a teacher</li>
        </ul>
        <p>Alerts and reports are kept after the chats are deleted, because the school may still have to act on them. To have them corrected or removed, speak to the school office.</p>
      </Section>

      <Section title="How we keep students safe">
        <p>Every message is checked before it is answered. Unsuitable requests are refused. If a message suggests that a student may hurt themselves, is being hurt or bullied, or that someone is in danger, the student is shown help lines and the school is told.</p>
        <p>No check is perfect. The AI helper is not an emergency service, and nobody watches it all the time.</p>
      </Section>

      <Section title="If someone needs help now">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <a href="tel:1098" className={LINK}>
              1098
            </a>
            , Childline, for children
          </li>
          <li>
            <a href="tel:14416" className={LINK}>
              14416
            </a>
            , Tele-MANAS, to talk to a counsellor
          </li>
          <li>
            <a href="tel:112" className={LINK}>
              112
            </a>
            , in an emergency
          </li>
        </ul>
      </Section>

      <Section title="Children’s data and the law">
        <p>The school decides which students use the AI helper, and collects consent from parents. We follow the child safety and data protection laws that apply to us. Speak to your school office with any question or complaint about your child’s data.</p>
      </Section>
    </main>
  );
}
