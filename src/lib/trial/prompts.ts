import type { Case } from "@/lib/cases/schema";
import { getPhase, opponentOf, ROLE_LABELS, type PhaseId, type StudentRole } from "./phases";

const RULES = `
KESİN KURALLAR:
- Yalnızca aşağıdaki VAKA DOSYASI'ndaki bilgileri kullan. Dosyada olmayan delil, tanık, tarih veya olgu UYDURMA.
- Delillere yalnızca dosyadaki id'leriyle (ör. D1) atıf yap ve atıf yaptıklarını "citedEvidence" listesine yaz.
- TCK maddelerine atıf yaparken emin olmadığın madde numarasını yazma.
- Öğrenci güçlü ve dosyaya dayanan bir argüman sunarsa bunu kabul edebilirsin; her şeye itiraz etme.
- Kısa konuş: en fazla 4 cümle.
- Türkçe yaz.
- YALNIZCA şu biçimde tek bir JSON nesnesi döndür, başka hiçbir şey yazma:
{"speaker": "<konuşan id>", "emotion": "sakin|sinirli|saskin|gergin|uzgun", "text": "<konuşma>", "citedEvidence": ["D1"]}
`.trim();

function caseDossier(c: Case, includeSecrets: boolean): string {
  const evidence = c.evidence
    .map((e) => `[${e.id}] ${e.title} (${e.type}): ${e.content}`)
    .join("\n");
  const characters = c.characters
    .map((ch) => {
      const lines = [
        `- id="${ch.id}" ${ch.name} (${ch.role}). Kişilik: ${ch.personality}`,
        `  Bildikleri: ${ch.knows.join("; ")}`,
        `  Bilmedikleri (sorulursa bilmediğini söyler): ${ch.doesNotKnow.join("; ") || "-"}`,
      ];
      if (includeSecrets && ch.hides.length) {
        lines.push(
          `  Sakladıkları (ancak öğrenci doğru ve ısrarlı soru sorarsa ortaya çıkar): ${ch.hides.join("; ")}`,
        );
      }
      return lines.join("\n");
    })
    .join("\n");
  return `VAKA DOSYASI — ${c.title}\n\nOLAY:\n${c.narrative}\n\nDELİLLER:\n${evidence}\n\nKARAKTERLER:\n${characters}`;
}

export function buildCharacterPrompt(c: Case, characterId: string): string {
  const ch = c.characters.find((x) => x.id === characterId);
  if (!ch) throw new Error(`Karakter bulunamadı: ${characterId}`);
  return `Bir ceza hukuku eğitim simülasyonunda ${ch.name} karakterini canlandırıyorsun. Mahkemede sorulan sorulara bu kişi olarak cevap ver. "speaker" alanına "${ch.id}" yaz.

${RULES}

${caseDossier(c, true)}`;
}

export function buildOpponentPrompt(c: Case, studentRole: StudentRole, phase: PhaseId): string {
  const opp = opponentOf(studentRole);
  const p = getPhase(phase);
  const args = c.arguments[opp].map((a, i) => `${i + 1}. ${a}`).join("\n");
  return `Bir ceza hukuku eğitim simülasyonunda ${ROLE_LABELS[opp]} rolündesin. Karşında ${ROLE_LABELS[studentRole]} rolünde bir hukuk öğrencisi var.
Şu anki aşama: ${p.title}. Bu aşamanın amacı: ${p.goal}
"speaker" alanına "${opp}" yaz.

Kullanabileceğin ana argümanlar (kendi sözlerinle ve duruma göre kullan, hepsini bir seferde sayma):
${args}

${RULES}

${caseDossier(c, false)}`;
}

export function buildJudgePrompt(c: Case, studentRole: StudentRole, finalSentence: string): string {
  const correct = c.qualification.correct.map((a) => `${a.article} (${a.note ?? ""})`).join(", ");
  const alternatives = c.qualification.acceptableAlternatives
    .map((a) => `${a.articles.map((x) => x.article).join(", ")} — ${a.reasoning}`)
    .join("\n");
  const proves = c.evidence.map((e) => `[${e.id}] ${e.proves}`).join("\n");
  return `Bir ceza hukuku eğitim simülasyonunda tarafsız hâkimsin. Duruşma kaydını oku, kısa bir gerekçeli karar yaz ve ${ROLE_LABELS[studentRole]} rolündeki öğrenciyi puanla.

Doğru nitelendirme: ${correct}
Kabul edilebilir alternatifler:
${alternatives || "-"}
Delillerin ispat ettiği:
${proves}
Ceza miktarı kural motorunca hesaplanmıştır, DEĞİŞTİRME: ${finalSentence}

Puanlama ölçütü: nitelendirme 0-30, delil kullanımı 0-25, hukuki gerekçe 0-25. (Ceza hesabı puanı ayrıca hesaplanır.)

${caseDossier(c, false)}

YALNIZCA şu biçimde tek bir JSON döndür:
{"text": "<gerekçeli karar, en fazla 8 cümle>", "scores": {"nitelendirme": 0, "delil": 0, "gerekce": 0}, "feedback": ["<öğrenciye 2-4 somut geri bildirim>"]}`;
}
