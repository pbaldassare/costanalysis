# Cost Analysis · Contesto del progetto

**Stato** — Prima versione delle schede progetto da provare insieme.

## Obiettivo

Riunire in un unico gestionale i progetti, le attività, i clienti, i costi e i guadagni. Ogni progetto Todoist è un centro di costo e di ricavo. Il prossimo passo è descrivere come si svolge il lavoro quotidiano e quali decisioni deve aiutare a prendere il gestionale.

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
| Todoist | Elenco progetti e attività aperte | Se recuperare lo storico e come gestire gli aggiornamenti |
| Supabase | Elenco progetti accessibili | Dove leggere le fatture e come associare i costi ai progetti |
| Altri portali | Da censire | Per ogni portale indicare quali dati servono e come ottenerli |
| Clienti e incassi | Inserimento manuale | Quali informazioni importare e quali inserire a mano |

Un progetto presente su un portale non prova che ci sia stato un addebito. Prima di calcolare il guadagno occorre definire quali importi usare e come evitare di contare due volte la stessa spesa.

## Stato della realizzazione

- Ogni scheda raccoglie costi, entrate, attività, obiettivi, strumenti, documenti e cliente. I dati importati da Todoist e Gmail sono riservati all’utente. Gli aggiornamenti dalle fonti esterne sono ancora manuali.
- Il risultato mensile o annuale è una stima per valuta. Confronta gli incassi registrati con i costi manuali previsti e le spese pagate o fatturate attribuite al progetto. Il saldo delle fatture può essere da verificare. Una scheda senza incassi registrati non viene classificata in perdita.
- Le spese condivise si ripartiscono per documento, in parti uguali o per percentuale. I collegamenti suggeriti agli strumenti restano da verificare.

## Prossima revisione

Scegliere un progetto, controllare le fatture, registrare un incasso e verificare insieme il margine. Stabilire poi come trattare le spese generali, i rimborsi e i costi duplicati tra fonti.

Questo documento è pubblico. Usare esempi anonimi e conservare separatamente dati personali, esportazioni, credenziali e fatture.

## Aggiornamento del 26 dicembre 2026

La pagina I miei costi distingue spese fisse, variabili e da analizzare. La frequenza rimane indipendente dalla categoria e dal tipo. Per Supabase si parte dalle fatture pagate, separando piani, consumi, branch, crediti e previsioni. Si collegano le righe tramite i riferimenti tecnici. I criteri di ripartizione tra più clienti sullo stesso ambiente sono ancora da decidere. Il report è privato e consultabile localmente.

## Scheda pilota e diario del progetto

Il titolare vuole partire da un progetto reale e verificare come si collegano la sua storia, gli strumenti, le attività e i risultati. La scheda raccoglie i collegamenti a Todoist, repository, database e cartella Drive. Il diario accetta note datate. Le anomalie si chiudono inserendo la data di risoluzione. La storia mostra anche i cambiamenti tecnici selezionati e i movimenti economici.

Il cliente che riceve la fattura può essere diverso dal nome del progetto. Nell’entrata si inseriscono importo lordo e IVA inclusa. Si registra il pagamento modificando la stessa voce e indicando la data effettiva. Un promemoria di pagamento da riconciliare non genera una seconda entrata.

Il costo mensile stimato rimane separato dalle righe documentate. Una singola riga di consumo del database non comprende il canone o gli sconti condivisi. Il risultato rimane distinto per valuta.
