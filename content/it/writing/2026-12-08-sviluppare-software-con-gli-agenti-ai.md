---
title: "Sviluppare software con gli agenti AI"
date: 2026-12-08
description: "Dall’inizio del 2026 non scrivo più codice a mano. Come lavoro con gli agenti AI, e come in Numen condividiamo lo stesso metodo in tutto il team."
---
Dall’inizio del 2026 non scrivo più codice a mano: lo scrivono gli agenti AI. Io scrivo la specifica e la passo a un agente, e quando la modifica è pronta leggo il diff e la provo prima di mandarla in produzione.

## Come lavoro

Di solito uso Claude Code e Codex, e parto da una specifica anche quando devo fare una piccola correzione.

```flow
Specifica: concordiamo cosa deve fare la modifica e come verificarlo
Piano: per ogni passaggio, i file da modificare e il test da eseguire
Implementazione: l’agente segue il piano e scrive i test insieme al codice
Review: faccio leggere il diff all’agente in una nuova sessione, poi lo leggo io
Scenari: i test end-to-end ricavati dalla specifica, sulla build, in un browser
Feature gate: dopo il merge scegliamo a chi abilitare la funzionalità
CI/CD: la pipeline esegue i controlli a ogni push e gestisce il deploy
```

La specifica è la parte a cui tengo di più. Se lascio un dettaglio in sospeso, di solito l’agente decide al posto mio, e non lo dice. Nel piano divido il lavoro in modifiche che riesco a controllare in una volta sola, e per ognuna indico un test.

Per la review apro una nuova sessione, così l’agente legge il diff senza avere davanti la conversazione da cui è nato: l’agente che ha scritto il codice tende a dare ragione a se stesso. Poi lo leggo io. Continuo a leggere codice tutti i giorni.

Poi provo la modifica. I test mi dicono che il codice fa quello che ho chiesto; provandola capisco se avevo chiesto la cosa giusta.

## Cosa dicono i numeri

Non sono l’unico a lavorare così, e le ricerche sono meno nette dei titoli.

Nel sondaggio di Stack Overflow, nel 2023 il 70% di chi ha risposto usava strumenti di AI per sviluppare o aveva intenzione di farlo, nel 2025 l’84%. Negli stessi anni, la percentuale di chi si fidava dell’accuratezza dei risultati è scesa dal 42% al 33%.

```chart
title: Gli strumenti di AI nelle risposte al sondaggio di Stack Overflow
unit: "%"
series: [Li usano o intendono usarli, Si fidano dei risultati]
rows:
  - [2023, 70, 42]
  - [2024, 76, 43]
  - [2025, 84, 33]
source: Stack Overflow Developer Survey, dal 2023 al 2025
href: https://survey.stackoverflow.co/2025/ai
```

Nel 2026 il sondaggio ha cambiato le domande, quindi il grafico si ferma al 2025. Quell’anno l’83% di chi ha risposto usava almeno uno strumento di AI al lavoro. Tra chi ha risposto alla domanda sulla fiducia, il 48% si fida del risultato quando può verificarlo facilmente e il 6,6% se ne fida per molti compiti, anche per decisioni di lavoro importanti. Corrisponde alla mia esperienza: il risultato spesso è buono, e lo controllo comunque tutto.

Lo studio che trovo più utile è quello di METR del 2025. Sviluppatori open source esperti hanno portato problemi reali dei loro progetti, e per ognuno un sorteggio stabiliva se potevano usare l’AI. Pensavano di metterci il 24% di tempo in meno. Quando potevano usare l’AI, ci hanno messo in media il 19% in più.

```chart
title: Tempo per ogni problema quando si poteva usare l’AI, rispetto a quando non si poteva (sotto zero è più veloce)
unit: "%"
series: [Differenza rispetto al tempo senza AI]
rows:
  - [Stima prima di ogni problema, -24]
  - [Stima dopo lo studio, -20]
  - [Tempo misurato, 19]
source: METR, luglio 2025
href: https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/
```

METR ha avviato un secondo studio nell’agosto 2025 e ne ha pubblicato un aggiornamento nel febbraio 2026. Stavolta le stime indicavano un risparmio di tempo, ma gli intervalli di confidenza erano compatibili anche con un rallentamento, e alcuni sviluppatori non hanno voluto partecipare o hanno escluso i problemi su cui volevano usare l’AI. Per METR questo rende difficile dire quanto tempo si guadagni. Non mi stupisce, perché in quell’anno gli strumenti sono cambiati molto.

Le grandi aziende dicono quanta parte del loro codice viene dall’AI, ognuna a modo suo. Nell’ottobre 2024 Google diceva che l’AI generava più di un quarto del codice nuovo, controllato e accettato dagli ingegneri. Ad aprile 2026 Sundar Pichai ha parlato del 75% del codice nuovo generato dall’AI e approvato dagli ingegneri, contro il 50% dell’autunno precedente. Anthropic conta le righe arrivate in produzione, e a maggio 2026 ne attribuiva a Claude oltre l’80%. GitHub conta le pull request: a settembre 2026 più del 40% partiva dalla bozza di un agente, contro il 17% di marzo.

La cosa che mi interessa di più è cosa succede ai team. Nel 2024 DORA ha visto che i team che usavano di più l’AI rilasciavano le modifiche un po’ più lentamente e i rilasci tendevano a essere meno stabili, e tra le cause possibili i ricercatori indicavano le modifiche più grandi, più difficili da verificare. Nel 2025 a un uso maggiore dell’AI corrispondeva invece un ritmo di consegna più alto, ma i rilasci restavano meno stabili. La loro sintesi è “AI is an amplifier”: l’AI amplifica i punti di forza delle organizzazioni che funzionano e i problemi di quelle in difficoltà. Tra le capacità che fanno la differenza mettono il lavoro a piccoli passi, un buon controllo di versione e una buona piattaforma interna.

Faros ha confrontato, per gli stessi team, i trimestri in cui usavano di più l’AI con quelli in cui la usavano meno. Nei primi ogni sviluppatore completava il 21% di attività in più e portava al merge il 98% di pull request in più, ma il tempo mediano in review cresceva del 91%, le pull request erano in media più grandi del 154% e i bug per sviluppatore crescevano del 9%.

```chart
title: Gli stessi team nei trimestri con più AI, rispetto a quelli con meno
unit: "%"
signed: true
series: [Variazione]
rows:
  - [Attività completate per sviluppatore, 21]
  - [Pull request portate al merge per sviluppatore, 98]
  - [Tempo mediano in review, 91]
  - [Dimensione media delle pull request, 154]
  - [Bug per sviluppatore, 9]
source: Faros AI, The AI Productivity Paradox, 2025
href: https://www.faros.ai/blog/ai-productivity-paradox-report-2025
```

Anche gli ingegneri di Anthropic si sono trovati con più codice in attesa di review: quella fatta dalle persone è diventata il collo di bottiglia. Per questo, nel mio modo di lavorare, la review e la dimensione di ogni modifica contano così tanto.

Poi c’è la sicurezza. Nei test di Veracode di ottobre 2026, i 18 modelli provati hanno superato in media il 62% dei controlli di sicurezza. È un motivo in più per leggere il diff di persona.

## Come lo facciamo in Numen

In Numen lavoriamo così come team. Abbiamo messo il processo per iscritto in skill condivise: istruzioni che ogni ingegnere dà ai suoi agenti, così una specifica, un piano o una review seguono gli stessi passaggi, chiunque li inizi. Coprono:

- come scrivere una specifica e trasformarla in un piano con le sue fasi di implementazione;
- code review ibride, prima il passaggio di un agente e poi quello di una persona;
- test unitari che gli agenti scrivono da soli, a partire dalla specifica;
- scenari end-to-end ricavati dalla specifica;
- un feature gate per ogni nuova funzionalità, così possiamo fare il merge prima del rilascio;
- pipeline di CI/CD con gli stessi controlli per tutti;
- un ambiente di sviluppo locale che funziona allo stesso modo su ogni macchina.

Sono gli strumenti a tenere uniforme il processo in tutto il team, senza che qualcuno debba farlo rispettare. Chi entra in squadra parte dallo stesso ambiente locale e dalle stesse skill che usiamo tutti.

## Fonti

- Stack Overflow Developer Survey: edizioni [2023](https://survey.stackoverflow.co/2023/#accuracy-of-ai-tools), [2024](https://survey.stackoverflow.co/2024/ai), [2025](https://survey.stackoverflow.co/2025/ai) e [2026](https://survey.stackoverflow.co/2026/ai/data)
- METR: [lo studio del 2025 su sviluppatori open source esperti](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/) e [l’aggiornamento di febbraio 2026](https://metr.org/blog/2026-02-24-uplift-update/)
- Google: [risultati del terzo trimestre 2024](https://blog.google/inside-google/message-ceo/alphabet-earnings-q3-2024/) e [Cloud Next 2026](https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/cloud-next-2026-sundar-pichai/)
- [Anthropic Institute, When AI builds itself](https://www.anthropic.com/institute/recursive-self-improvement)
- [GitHub Octoverse 2026](https://github.blog/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/)
- DORA: [il report 2024](https://dora.dev/research/2024/dora-report/) e [il report 2025 sullo sviluppo con l’AI](https://dora.dev/research/2025/dora-report/)
- [Faros AI, The AI Productivity Paradox](https://www.faros.ai/blog/ai-productivity-paradox-report-2025)
- [Veracode, ottobre 2026](https://www.veracode.com/press-release/veracode-finds-first-meaningful-gain-in-ai-code-security-since-2025-as-average-pass-rate-hits-62)
