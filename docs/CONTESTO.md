# Cost Analysis · Contesto del progetto

**Stato** — Raccolta delle esigenze. Il flusso di lavoro è ancora da definire.

## Obiettivo

Riunire in un unico gestionale i progetti, le attività, i clienti, i costi e i guadagni. La prima versione si concentra sulle spese. Il prossimo passo è descrivere come si svolge il lavoro quotidiano e quali decisioni deve aiutare a prendere il gestionale.

## Punti già definiti

- Mantenere lo stile grafico di Gestiquot.
- Usare Todoist come fonte iniziale per i progetti e le attività.
- Usare Supabase e gli altri portali da individuare come fonti per i servizi e i relativi costi.
- Tenere i dati del gestionale separati dalle altre applicazioni presenti nello stesso progetto Supabase.

## Come voglio lavorare

Spazio per il racconto del flusso reale, da completare con il titolare del progetto. Partire da un esempio anonimo e seguire il lavoro dall’apertura del progetto fino all’incasso.

| Momento | Domanda da chiarire |
| --- | --- |
| Inizio giornata | Quali informazioni voglio trovare appena apro il gestionale? |
| Clienti e progetti | Come distinguo un lavoro per un cliente da un progetto interno o condiviso? |
| Attività | Dove creo, assegno e completo le attività? Cosa deve restare in Todoist? |
| Costi | Come ripartisco una fattura che copre più progetti? |
| Entrate | Voglio distinguere preventivato, fatturato e incassato? |
| Risultato | Come definisco il guadagno e per quale periodo, cliente o progetto voglio leggerlo? |

## Origine dei dati

| Fonte | Disponibile oggi | Da decidere |
| --- | --- | --- |
| Todoist | Elenco progetti e attività aperte | Quali includere, se recuperare lo storico e come gestire gli aggiornamenti |
| Supabase | Elenco progetti accessibili | Dove leggere le fatture e come associare i costi ai progetti |
| Altri portali | Da censire | Per ogni portale indicare quali dati servono e come ottenerli |
| Clienti e incassi | Fonte da individuare | Quali informazioni importare e quali inserire a mano |

Un progetto presente su un portale non prova che ci sia stato un addebito. Prima di calcolare il guadagno occorre definire quali importi usare e come evitare di contare due volte la stessa spesa.

## Stato della realizzazione

- L’app attuale gestisce costi in euro, ricorrenze, filtri per progetto e riepiloghi mensili.
- Nel database è stata predisposta una struttura preliminare per clienti, progetti, attività, entrate e importazione. Le nuove sezioni non sono ancora disponibili nell’interfaccia.
- I dati iniziali sono stati raccolti in locale. Non è stato eseguito alcun caricamento di dati reali nel gestionale né è attiva una sincronizzazione.

## Prossimo aggiornamento

Raccogliere la descrizione del titolare, riportare qui il flusso concordato e ordinare le funzioni per priorità. Per ogni decisione annotare la data, la scelta e il motivo.

Questo documento è pubblico. Usare esempi anonimi e conservare separatamente dati personali, esportazioni, credenziali e fatture.

## Aggiornamento del 26 dicembre 2026

La pagina I miei costi distingue spese fisse, variabili e da analizzare. La frequenza rimane indipendente dalla categoria e dal tipo. Per Supabase si parte dalle fatture pagate, separando piani, consumi, branch, crediti e previsioni. Si collegano le righe tramite i riferimenti tecnici. I criteri di ripartizione tra più clienti sullo stesso ambiente sono ancora da decidere. Il report è privato e consultabile localmente.
