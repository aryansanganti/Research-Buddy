const summaryFields = [
  'datasets', 'preprocessing', 'model_architecture', 'training_procedure', 'evaluation', 'missing_details',
];

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isStringList = (value) => Array.isArray(value) && value.every((item) => typeof item === 'string');
const isConfidence = (value) => Number.isFinite(value) && value >= 0 && value <= 100;

export function normalizeAnalysis(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Empty analysis');
  const data = JSON.parse(text.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1'));
  const summary = data?.summary;
  const graph = data?.graph;

  if (!isObject(summary) || !summaryFields.every((field) => isStringList(summary[field])) ||
      !isObject(summary.hyperparameters) || !isConfidence(summary.overall_confidence) ||
      !Array.isArray(graph?.nodes) || !Array.isArray(graph?.links) || typeof data.code !== 'string' ||
      !Array.isArray(data.reasoning) || !Array.isArray(data.variants)) {
    throw new Error('Malformed analysis');
  }

  if (graph.nodes.some((node) => typeof node?.id !== 'string' || typeof node.label !== 'string' || typeof node.group !== 'string')) {
    throw new Error('Malformed graph nodes');
  }
  const nodeIds = new Set(graph.nodes.map(({ id }) => id));
  if (graph.links.some((link) => !nodeIds.has(link?.source) || !nodeIds.has(link?.target) || !Number.isFinite(link.value))) {
    throw new Error('Malformed graph links');
  }
  if (data.reasoning.some((item) => typeof item?.topic !== 'string' || typeof item.explanation !== 'string' ||
      typeof item.is_assumption !== 'boolean' || !isConfidence(item.confidence_score)) ||
      data.variants.some((item) => ['name', 'type', 'description', 'rationale', 'expected_accuracy_impact', 'expected_compute_impact']
        .some((field) => typeof item?.[field] !== 'string'))) {
    throw new Error('Malformed analysis details');
  }

  return data;
}
