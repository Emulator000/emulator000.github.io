---
title: "Sviluppare software con gli agenti AI"
date: 2026-12-08
description: "Dall’inizio del 2026 il mio codice lo scrivono gli agenti AI. Come lavoro con loro, cosa dicono gli studi e come in Numen condividiamo lo stesso metodo."
---
Dall’inizio del 2026 il codice lo scrivono gli agenti AI: per ogni modifica preparo una specifica e la passo all’agente, e quando ha finito leggo il diff e provo il risultato prima di mandarlo in produzione.

## Dalla specifica al rilascio

Di solito uso Claude Code e Codex. Anche per una piccola correzione parto dalla specifica, in cui metto per iscritto cosa deve cambiare e come verificarlo.

```flow
Specifica: concordiamo cosa deve fare la modifica e come verificarlo
Piano: per ogni passaggio, i file da modificare e il test da eseguire
Implementazione: l’agente segue il piano e scrive i test insieme al codice
Review: faccio leggere il diff all’agente in una nuova sessione, poi lo leggo io
Scenari: i test end-to-end ricavati dalla specifica, sulla build, in un browser
Feature gate: dopo il merge scegliamo a chi abilitare la funzionalità
CI/CD: la pipeline esegue i controlli a ogni push e gestisce il deploy
```

La specifica è il passaggio a cui tengo di più perché, se lascio un dettaglio in sospeso, in genere l’agente decide per conto suo senza segnalarmelo. Nel piano suddivido il lavoro in modifiche abbastanza piccole da poterle rivedere in una volta sola e associo un test a ogni passaggio.

L’agente che ha scritto il codice tende a confermare le proprie scelte. Per la review apro quindi una nuova sessione, dove può esaminare il diff senza la conversazione da cui è nato. Poi lo leggo anch’io, ed è così che continuo a leggere codice tutti i giorni.

Una volta che i test confermano che il codice fa ciò che ho chiesto, provo la modifica per capire se ho chiesto la cosa giusta.

## Cosa dicono gli studi

Anche altri sviluppatori lavorano così, ma dagli studi emerge un quadro meno netto di quello che si ricava dai titoli.

Nel sondaggio di Stack Overflow del 2023 il 70% dei partecipanti usava strumenti di AI per sviluppare o intendeva usarli. Nel 2025 la quota era salita all’84%, mentre nello stesso periodo la percentuale di chi si fidava dell’accuratezza dei risultati era scesa dal 42% al 33%.

```chart
title: Chi usa o intende usare strumenti di AI e chi si fida dei risultati, nel sondaggio di Stack Overflow
unit: "%"
series: [Li usano o intendono usarli, Si fidano dei risultati]
rows:
  - [2023, 70, 42]
  - [2024, 76, 43]
  - [2025, 84, 33]
source: Stack Overflow Developer Survey, dal 2023 al 2025
href: https://survey.stackoverflow.co/2025/ai
```

Il grafico si ferma al 2025 perché nel 2026 Stack Overflow ha cambiato le domande. Nell’edizione del 2026 l’83% dei partecipanti usava almeno uno strumento di AI al lavoro. Tra chi ha risposto alla domanda sulla fiducia, il 48% si fidava del risultato quando poteva verificarlo facilmente e il 6,6% si fidava anche per molti compiti, comprese decisioni di lavoro importanti. Nel mio lavoro ottengo spesso buoni risultati, ma continuo a verificarli per intero.

Lo studio che trovo più utile è quello condotto da METR nel 2025. Gli sviluppatori coinvolti, tutti con esperienza nell’open source, hanno portato problemi reali dei propri progetti. Per ciascun problema un sorteggio stabiliva se potevano usare l’AI. Si aspettavano di impiegare il 24% di tempo in meno, ma quando potevano usarla ci hanno messo in media il 19% in più.

```chart
title: Tempo per problema con e senza accesso all’AI (i valori negativi indicano un risparmio di tempo)
unit: "%"
series: [Differenza rispetto al tempo senza AI]
rows:
  - [Stima prima di ogni problema, -24]
  - [Stima dopo lo studio, -20]
  - [Tempo misurato, 19]
source: METR, luglio 2025
href: https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/
```

METR ha avviato un secondo studio nell’agosto 2025 e nel febbraio 2026 ha pubblicato un aggiornamento. Le stime indicavano un risparmio di tempo, ma gli intervalli di confidenza erano compatibili anche con un rallentamento. Alcuni sviluppatori avevano rinunciato a partecipare, altri avevano escluso i problemi su cui volevano usare l’AI. Secondo METR questo rende difficile quantificare l’eventuale risparmio, e in quell’anno anche gli strumenti sono cambiati parecchio.

Le grandi aziende misurano il contributo dell’AI al codice con criteri diversi. Nell’ottobre 2024 Google dichiarava che più di un quarto del nuovo codice era generato dall’AI, poi verificato e accettato dagli ingegneri. Ad aprile 2026, secondo Sundar Pichai, la quota generata dall’AI e approvata dagli ingegneri era del 75%, rispetto al 50% dell’autunno precedente. Anthropic conta le righe arrivate in produzione e a maggio 2026 ne attribuiva a Claude oltre l’80%. GitHub considera invece le pull request. A settembre 2026 più del 40% nasceva dalla bozza di un agente, contro il 17% di marzo.

Mi interessa soprattutto capire come cambia il lavoro del team. Nel 2024 DORA ha osservato che i team che usavano di più l’AI consegnavano le modifiche un po’ più lentamente e che i loro rilasci tendevano a essere meno stabili. Una delle possibili spiegazioni, secondo i ricercatori, era la dimensione delle modifiche, perché una modifica più estesa è più difficile da verificare. Nel 2025 a un uso maggiore dell’AI si associava un ritmo di consegna più alto, ma i rilasci restavano meno stabili. La loro sintesi è “AI is an amplifier”: l’AI amplifica i punti di forza delle organizzazioni che funzionano bene e i problemi di quelle in difficoltà. Tra i fattori che fanno la differenza citano il lavoro per piccole modifiche, un buon controllo di versione e una buona piattaforma interna.

Faros ha confrontato, per ciascun team, i trimestri di maggiore e minore utilizzo dell’AI. Nei trimestri di maggiore utilizzo ogni sviluppatore completava il 21% di attività in più e portava al merge il 98% di pull request in più. In media le pull request erano più grandi del 154%, il tempo mediano in review aumentava del 91% e i bug per sviluppatore del 9%.

```chart
title: Confronto tra trimestri di maggiore e minore utilizzo dell’AI negli stessi team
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

Anthropic dice lo stesso dei suoi ingegneri: con più codice in arrivo, la review fatta dalle persone è diventata il collo di bottiglia. Per questo cerco di contenere la dimensione di ogni modifica e dedico tempo alla review.

Un altro motivo per cui leggo il diff di persona è la sicurezza. Nei test di ottobre 2026 i 18 modelli esaminati da Veracode hanno superato in media il 62% dei controlli di sicurezza.

## Come lavoriamo in Numen

In Numen abbiamo raccolto il nostro modo di lavorare in una serie di skill condivise. Ogni ingegnere dà ai propri agenti le stesse istruzioni, così i passaggi per scrivere una specifica, preparare un piano o rivedere il codice sono gli stessi per chiunque avvii il lavoro. Le skill coprono:

- Stesura della specifica e suddivisione del piano in fasi di implementazione
- Code review in due passaggi, prima da parte di un agente, poi di una persona
- Test unitari che gli agenti scrivono in autonomia a partire dalla specifica
- Scenari end-to-end ricavati dalla specifica
- Un feature gate per ogni nuova funzionalità, per poter fare il merge prima del rilascio
- Pipeline di CI/CD con gli stessi controlli per tutti
- Un ambiente di sviluppo locale che funziona allo stesso modo su ogni macchina

Gli strumenti applicano le istruzioni condivise, senza che qualcuno debba farle rispettare a ogni passaggio. Chi entra nel team parte dallo stesso ambiente locale e usa le stesse skill dei colleghi.

## Fonti

- Stack Overflow Developer Survey: edizioni [2023](https://survey.stackoverflow.co/2023/#accuracy-of-ai-tools), [2024](https://survey.stackoverflow.co/2024/ai), [2025](https://survey.stackoverflow.co/2025/ai) e [2026](https://survey.stackoverflow.co/2026/ai/data)
- METR: [lo studio del 2025 su sviluppatori open source esperti](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/) e [l’aggiornamento di febbraio 2026](https://metr.org/blog/2026-02-24-uplift-update/)
- Google: [risultati del terzo trimestre 2024](https://blog.google/inside-google/message-ceo/alphabet-earnings-q3-2024/) e [Cloud Next 2026](https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/cloud-next-2026-sundar-pichai/)
- [Anthropic Institute, When AI builds itself](https://www.anthropic.com/institute/recursive-self-improvement)
- [GitHub Octoverse 2026](https://github.blog/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/)
- DORA: [il report 2024](https://dora.dev/research/2024/dora-report/) e [il report 2025 sullo sviluppo con l’AI](https://dora.dev/research/2025/dora-report/)
- [Faros AI, The AI Productivity Paradox](https://www.faros.ai/blog/ai-productivity-paradox-report-2025)
- [Veracode, ottobre 2026](https://www.veracode.com/press-release/veracode-finds-first-meaningful-gain-in-ai-code-security-since-2025-as-average-pass-rate-hits-62)
