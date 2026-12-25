# PaperScope evaluation: detailed results

## Papers used

The PDFs are not included in the repository. Filenames match `source_file` in `dataset.json`.

| file | paper | pages |
|---|---|---|
| `3745238_3745257.pdf` | Lu Liu, *Research on dynamic adjustment and risk management of quantitative portfolio optimization and high-frequency trading strategies based on machine learning* | 5 |
| `mathematics-10-03302.pdf` | Gil Cohen, *Algorithmic Trading and Financial Forecasting Using Advanced Artificial Intelligence Methodologies* | 13 |
| `mathematics-11-01985.pdf` | Zhang, Ye and Lai, *Stock Price Prediction Using CNN-BiLSTM-Attention Model* | 18 |
| `sec19-mirsky_0.pdf` | Mirsky et al., *CT-GAN: Malicious Tampering of 3D Medical Imagery using Deep Learning* | 19 |
| `s11432-020-2955-6.pdf` | You, Wang et al., 6G wireless communication networks survey (Science China Information Sciences, 2021) | 74 |

## Method

- **Dataset (`dataset.json`).** 49 questions: Liu 10, Cohen 10, CNN-BiLSTM 9, CT-GAN 10, 6G survey 10. Of these, 45 are answerable and have a reference answer plus gold pages (PDF page numbers that contain the answer); 4 are unanswerable and should get "I cannot find the answer". Question types: metadata, summary, factual, method, numeric, table, multi-page and one figure probe.
- **Running.** Each question was typed into the app and the answer and the displayed source pages were recorded. Questions for one paper were asked in one continuous conversation, so chat history and follow-up query rewriting were active.
- **Grading (`manual_grades.csv`).** Each answer was compared with its reference answer: 1 = all key facts correct, 0.5 = partly correct or missing key facts, 0 = wrong, off-topic or a false "not found". Unanswerable questions score 1 for a refusal and for a reply that invents nothing. The grader was an LLM (Claude); the grades have not been independently verified.
- **Retrieval measure.** For each answerable question, whether any gold page was among the source pages shown by the app, and what fraction of the gold pages were shown. This is page-level only and ignores ranking.

## Answer quality

| paper | n | mean | correct | partial | wrong |
|---|---|---|---|---|---|
| Liu | 9 | 0.78 | 5 | 4 | 0 |
| Cohen | 9 | 0.78 | 6 | 2 | 1 |
| CNN-BiLSTM | 9 | 0.61 | 5 | 1 | 3 |
| CT-GAN | 9 | 0.39 | 2 | 3 | 4 |
| 6G survey | 9 | 0.78 | 5 | 4 | 0 |
| **All** | **45** | **0.67** | **23** | **14** | **8** |

| question type | n | mean |
|---|---|---|
| metadata | 3 | 1.00 |
| figure probe | 1 | 1.00 |
| numeric | 5 | 0.80 |
| factual | 13 | 0.69 |
| method | 8 | 0.69 |
| multi-page | 6 | 0.58 |
| summary | 3 | 0.50 |
| table | 6 | 0.42 |

## Retrieval (pages shown as sources)

| paper | n | gold page shown | mean share of gold pages shown |
|---|---|---|---|
| Liu | 9 | 8 | 0.89 |
| Cohen | 9 | 8 | 0.89 |
| CNN-BiLSTM | 9 | 8 | 0.83 |
| CT-GAN | 9 | 7 | 0.69 |
| 6G survey | 9 | 9 | 0.89 |
| **All** | **45** | **40 (89%)** | **0.84** |

## Unanswerable questions

| question | result |
|---|---|
| liu-10: number of Transformer layers and attention heads | refused |
| cohen-10: Sharpe ratio of the author's own trading system | refused |
| ctgan-10: detection accuracy of the authors' own defense | soft refusal: said the accuracy is not stated, invented no number |
| sixg-10: first operator with a commercial 6G network | refused (different wording) |

Each was asked once, so this shows the app can refuse, not that it always does.

A fifth probe (a "Savgol-TCN" method mentioned once in the CNN-BiLSTM paper) was removed because the paper itself contains the sentence the model repeated, so the label was ambiguous.

## Where the 22 imperfect answers went wrong

| stage | not fully correct | of which wrong (0) |
|---|---|---|
| a gold page was among the sources | 18 | 5 |
| no gold page among the sources | 4 | 3 |

(One more question, cnn-01, had no gold page among the sources but was still answered correctly, because the writer always receives the opening chunks of the paper.)

Failure patterns, with examples:

1. **False "not found" despite retrieving the page.** ctgan-03 and ctgan-06 said the information was missing although the pages containing it were among the sources. sixg-08 gave half the answer and said the obstacles were not described.
2. **Near-identical tables mixed up.** The CNN-BiLSTM paper has one results table per stock index. cnn-05, cnn-07 and cnn-09 returned numbers from the wrong table; cnn-09 repeated the previous answer's numbers.
3. **Confident false claims with a citation.** cohen-01 said the author ran his own trading experiments and cited page 11; the paper is a review.
4. **Retrieval misses.** cohen-04 (SVM weakness, page 5), ctgan-05 (hospital penetration test, page 9) and ctgan-09 (countermeasures, page 15). For ctgan-09 the reference-list pages were retrieved instead.
5. **Prompt artefacts.** Some answers contain leaked internal tags such as "[Source: Unknown, Page: 5]", open with "Based on the provided research context, I can answer the user's question as follows:", or repeat earlier answers.
6. **Interface issue.** Source chips are shown under refusals, which implies the answer was found on those pages.

## Limitations of this evaluation

- Small: 45 answerable questions, so one question moves the mean by about 0.02.
- Each question was run once; the model is not fully deterministic, so a rerun could grade differently.
- A single LLM grader; no second human grader. Several grades are judgement calls (for example liu-05, cohen-09 and sixg-04).
- Questions were written by the project author, with an AI assistant's help, from the papers.
- The conversation was continuous, so history and query rewriting affected answers (see the cnn-09 repeat above). Single-question runs may behave differently.
- Retrieval is measured only at page level and without ranking.

## Planned next

- Re-ask the 9 failed or false-refusal questions (cohen-01, cohen-04, cnn-05, cnn-07, cnn-09, ctgan-03, ctgan-05, ctgan-06, ctgan-09) in a fresh chat to isolate the effect of conversation history.
- Fix prompt artefacts and test a larger context window for the writer.
- Exclude reference lists from the index and compare MMR, hybrid search and reranking on the same questions.