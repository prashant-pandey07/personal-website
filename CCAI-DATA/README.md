# CC-AI: a Nepali conversational language model, built from scratch

**CC-AI** (Commercial Conversational Artificial Intelligence) is a student team project to design, train and openly share a small language model that holds conversations in Nepali.

> **Status: planning and data collection.** No trained CC-AI model has been released. Numbers marked *estimate* have not been measured. Weights and datasets will be published only after their licences are cleared (see [DATA_LICENSES.md](DATA_LICENSES.md)).

## Goal

A model of about **47.7 million parameters**, pretrained from random weights, that can:

- reply in fluent, correctly spelled Nepali (Devanagari);
- match formal (तपाईं) and informal (तिमी) speech;
- follow a conversation over several turns;
- say when it does not know something, and refuse harmful requests politely;
- attempt simple maths (a stretch goal, expected to be unreliable at this size).

It is **not** expected to know many facts or compete with large models. For scale: the Arkios paper reports that a 1.04B-parameter English–Nepali model trained on 150B tokens scored 0.306 on Nepali reading comprehension, where chance is 0.25 ([arXiv:2608.30092](https://arxiv.org/pdf/2608.30092)).

```text
User:      तिमीसँग कस्तो फोन छ?
Assistant: म एआई सहायक हुँ, त्यसैले मसँग फोन छैन। तिमी फोन किन्ने सोच्दै छौ?
```
*(An example of the intended behaviour, written by hand. It is not model output.)*

## Model at a glance

| Item | Choice |
| --- | --- |
| Type | Decoder-only Transformer, Qwen3-style block |
| Parameters (main model, "M") | 47.66M at 16,000 vocabulary |
| Layers / width | 14 / 512 |
| Attention | Grouped-query, 8 query and 2 key-value heads, RoPE, QK-norm |
| Feed-forward | SwiGLU, hidden size 1,408 |
| Context | 2,048 tokens |
| Tokenizer | SentencePiece (Unigram and BPE to be compared) |
| Training hardware | Free NVIDIA T4 (Google Colab; Kaggle as a possible second environment) |
| Pretraining budget | About 3B tokens, then fine-tuning on human conversations |

## How it is built

1. **Clean** public Nepali text and remove duplicates.
2. **Tokenize** with a frozen, versioned tokenizer.
3. **Experiment** on a 25M model (S) before spending GPU time on M.
4. **Pretrain** M with a warmup–stable–decay schedule.
5. **Fine-tune** on conversations written by people.
6. **Evaluate** with automatic checks and human raters.
7. **Export** for inference on an ordinary CPU.

## Documentation

| Document | What is inside |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | Model design, formulas, configurations, rejected options |
| [Tokenizer](docs/TOKENIZER.md) | Normalization, reserved tokens, selection test |
| [Pretraining data](docs/DATA.md) | Sources, audit findings, cleaning pipeline |
| [Training](docs/TRAINING.md) | Phases, T4 recipe, checkpoints and recovery |
| [Conversation data](docs/CONVERSATION_DATA.md) | Format, categories, review, fine-tuning |
| [Evaluation](docs/EVALUATION.md) | Tests, experiments, release gates |
| [Deployment](docs/DEPLOYMENT.md) | Running the model on a laptop |
| [Roadmap](ROADMAP.md) | Timeline, checklist, open questions |
| [Model card](MODEL_CARD.md) | Intended use and limits |
| [Data licences](DATA_LICENSES.md) | What may and may not be shared |
| [Contributing](CONTRIBUTING.md) | How to help |

## Team roles

| Role | Work |
| --- | --- |
| Team lead | Architecture, data cleaning, Colab training, testing, releases |
| Members | Collect, write and review conversations (a phone is enough) |

## Licence

Code and documentation: see the `LICENSE` file once added. A code licence does **not** cover datasets or model weights.
