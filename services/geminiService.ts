import type { AnalysisResult, FileData } from '../types';

async function requestAnalysis<T>(route: string, payload: unknown): Promise<T> {
  const response = await fetch(`/api/${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Research Buddy is unavailable.');
  return result as T;
}

export const analyzePaper = (files: FileData[]): Promise<AnalysisResult> =>
  requestAnalysis<AnalysisResult>('analyze', { files });

export async function chatWithPaperContext(prompt: string, context: AnalysisResult): Promise<string> {
  try {
    const summary = JSON.stringify({ summary: context.summary, reasoning: context.reasoning }).slice(0, 24000);
    const answer = await requestAnalysis<{ text: string }>('chat', { prompt, context: summary });
    return answer.text;
  } catch {
    return 'Research Buddy could not answer this question. Try again.';
  }
}

export function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
