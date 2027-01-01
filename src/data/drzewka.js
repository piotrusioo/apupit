// Gotowe drzewka: uproszczone schematy do ćwiczenia, każdy krok oparty na przepisie z tekstów w Książkach.
// cases: krótki stan faktyczny i droga przez drzewko
export const DRZEWKA = [
  { id: 'd-szkoda', title: 'Czy ktoś musi naprawić szkodę?', subject: 'Prawo cywilne', law: 'kc', text: `Czy powstała szkoda?
  nie: Nie ma czego naprawiać. Bez szkody nie ma odszkodowania (art. 361 k.c.)
  tak: Czy szkoda jest normalnym następstwem tego, co zrobiła ta osoba?
    nie: Nie odpowiada. Odpowiada się tylko za normalne następstwa (art. 361 § 1 k.c.)
    tak: Czy sprawca ukończył 13 lat?
      nie: Sam nie odpowiada za szkodę (art. 426 k.c.). Sprawdź, czy nie odpowiada ktoś, kto miał go pilnować
      tak: Czy można mu przypisać winę?
        nie: Nie odpowiada na zasadzie winy (art. 415 k.c.). Sprawdź jeszcze zasadę ryzyka i słuszności
        tak: Musi naprawić szkodę (art. 415 k.c.)`,
    cases: [['Dwudziestoletni Kuba, wpatrzony w telefon, wjechał hulajnogą w zaparkowany samochód i porysował drzwi.', 'tak tak tak tak'], ['Dziewięcioletnia Ola rzuciła kamieniem i wybiła sąsiadowi szybę.', 'tak tak nie'], ['Marek spóźnił się na spotkanie z kolegą. Kolega się zdenerwował, ale nic nie stracił.', 'nie']] },
  { id: 'd-umowa', title: 'Czy umowa jest ważna? Wiek i zdolność', subject: 'Prawo cywilne', law: 'kc', text: `Czy ta osoba ukończyła 13 lat i nie jest ubezwłasnowolniona całkowicie?
  nie: Czy to zwykła umowa w drobnej, bieżącej sprawie życia codziennego?
    nie: Umowa jest nieważna (art. 14 § 1 k.c.)
    tak: Czy umowa została już wykonana?
      nie: Jeszcze nie jest ważna. Staje się ważna dopiero z chwilą wykonania (art. 14 § 2 k.c.)
      tak: Czy rażąco krzywdzi tę osobę?
        tak: Umowa jest nieważna (art. 14 § 2 k.c.)
        nie: Umowa jest ważna (art. 14 § 2 k.c.)
  tak: Czy jest pełnoletnia i nie jest ubezwłasnowolniona częściowo?
    tak: Ma pełną zdolność do czynności prawnych, z tego powodu umowa nie upadnie (art. 11 k.c.)
    nie: Czy to zwykła umowa w drobnej, bieżącej sprawie życia codziennego?
      tak: Umowa jest ważna bez zgody rodzica lub kuratora (art. 20 k.c.)
      nie: Czy osoba zaciąga zobowiązanie albo rozporządza swoim prawem?
        nie: Zgoda nie jest potrzebna (art. 17 k.c.)
        tak: Czy przedstawiciel ustawowy się zgodził?
          tak: Umowa jest ważna (art. 17 k.c.)
          nie: Umowa czeka na potwierdzenie przez przedstawiciela (art. 18 § 1 k.c.)`,
    cases: [['Piętnastoletnia Zosia kupiła od dorosłego skuter za 4000 zł. Rodzice o niczym nie wiedzą.', 'tak nie nie tak nie'], ['Siedmioletni Jaś kupił w sklepie lizaka, zapłacił i go zjadł.', 'nie tak tak nie'], ['Szesnastoletni Michał kupił bilet autobusowy.', 'tak nie tak']] },
  { id: 'd-przestepstwo', title: 'Czy to jest przestępstwo?', subject: 'Prawo karne', law: 'kk', text: `Czy ustawa zabraniała tego czynu pod groźbą kary już wtedy, gdy go popełniono?
  nie: Nie ma odpowiedzialności karnej (art. 1 § 1 k.k.)
  tak: Czy społeczna szkodliwość czynu jest większa niż znikoma?
    nie: To nie jest przestępstwo (art. 1 § 2 k.k.)
    tak: Czy sprawca działał w obronie koniecznej i nie przekroczył jej granic?
      tak: Nie popełnia przestępstwa (art. 25 § 1 k.k.)
      nie: Czy sprawcy można przypisać winę w czasie czynu?
        nie: Nie popełnia przestępstwa (art. 1 § 3 k.k.)
        tak: To przestępstwo. Sprawdź jeszcze wiek sprawcy (art. 10 k.k.)`,
    cases: [['Adam celowo zniszczył warty 9000 zł rower sąsiada, bo się pokłócili. Jest zdrowy i trzeźwy.', 'tak tak nie tak'], ['Ewa zrobiła coś, co ustawa uznała za przestępstwo dopiero pół roku później.', 'nie'], ['Napastnik zaczął dusić Pawła. Paweł odepchnął go, a napastnik złamał rękę.', 'tak tak tak']] },
  { id: 'd-obrona', title: 'Obrona konieczna krok po kroku', subject: 'Prawo karne', law: 'kk', text: `Czy był zamach na dobro chronione prawem?
  nie: To nie jest obrona konieczna (art. 25 § 1 k.k.)
  tak: Czy zamach był bezprawny?
    nie: To nie jest obrona konieczna (art. 25 § 1 k.k.)
    tak: Czy zamach był bezpośredni, czyli działo się to teraz?
      nie: To nie jest obrona konieczna (art. 25 § 1 k.k.)
      tak: Czy broniący się przekroczył granice obrony, na przykład użył sposobu niewspółmiernego do zagrożenia?
        nie: Działa w obronie koniecznej i nie popełnia przestępstwa (art. 25 § 1 k.k.)
        tak: Czy napastnik wdarł się do mieszkania, domu albo na ogrodzony teren przy nim?
          tak: Czy przekroczenie granic było rażące?
            nie: Nie podlega karze (art. 25 § 2a k.k.)
            tak: Ten przepis nie chroni. Sąd może jednak złagodzić karę albo od niej odstąpić (art. 25 § 2 k.k.)
          nie: Czy działał ze strachu lub wzburzenia, które da się usprawiedliwić zamachem?
            tak: Nie podlega karze (art. 25 § 3 k.k.)
            nie: Sąd może nadzwyczajnie złagodzić karę, a nawet od niej odstąpić (art. 25 § 2 k.k.)`,
    cases: [['Wczoraj Tomek dostał w twarz od Karola. Dziś Tomek poszedł do Karola i mu oddał.', 'tak tak nie'], ['Złodziej wyrywa Annie torebkę. Anna odpycha go i ucieka.', 'tak tak tak nie'], ['Policjant zgodnie z prawem zatrzymuje Roberta. Robert go bije, bo nie chce jechać na komisariat.', 'tak nie']] },
  { id: 'd-zasiedzenie', title: 'Czy doszło do zasiedzenia nieruchomości?', subject: 'Prawo cywilne', law: 'kc', text: `Czy ta osoba włada nieruchomością jak właściciel (posiadacz samoistny), choć nim nie jest?
  nie: Nie zasiedzi. Najemca czy dzierżawca nie włada jak właściciel (art. 172 § 1 k.c.)
  tak: Czy posiada nieprzerwanie?
    nie: Przerwany czas się nie liczy (art. 172 § 1 k.c.)
    tak: Czy uzyskała posiadanie w dobrej wierze?
      tak: Czy minęło 20 lat?
        tak: Nabywa własność (art. 172 § 1 k.c.)
        nie: Jeszcze za wcześnie (art. 172 § 1 k.c.)
      nie: Czy minęło 30 lat?
        tak: Nabywa własność mimo złej wiary (art. 172 § 2 k.c.)
        nie: Jeszcze za wcześnie (art. 172 § 2 k.c.)`,
    cases: [['Pan Jan od 32 lat bez przerwy uprawia cudzą działkę jak swoją i od początku wie, że nie jest jego.', 'tak tak nie tak'], ['Pani Maria wynajmuje mieszkanie od 35 lat i co miesiąc płaci czynsz.', 'nie'], ['Rodzina od 15 lat włada bez przerwy pasem gruntu, w usprawiedliwionym przekonaniu, że należy do niej.', 'tak tak tak nie']] },
  { id: 'd-termin', title: 'Spóźniony termin w procesie cywilnym', subject: 'Postępowanie cywilne', law: 'kpc', text: `Czy strona spóźniła się bez swojej winy?
  nie: Sąd nie przywróci terminu (art. 168 § 1 k.p.c.)
  tak: Czy spóźnienie ma dla niej złe skutki w procesie?
    nie: Przywrócenie nie jest dopuszczalne (art. 168 § 2 k.p.c.)
    tak: Czy wniosek złożono w ciągu tygodnia, odkąd przeszkoda ustała?
      nie: Wniosek jest spóźniony (art. 169 § 1 k.p.c.)
      tak: Czy razem z wnioskiem strona dokonała spóźnionej czynności?
        nie: Wniosek ma brak. Czynności trzeba dokonać równocześnie (art. 169 § 3 k.p.c.)
        tak: Czy od uchybionego terminu minął już rok?
          tak: Przywrócenie tylko w wypadkach wyjątkowych (art. 169 § 4 k.p.c.)
          nie: Sąd przywróci termin (art. 168 § 1 k.p.c.)`,
    cases: [['Pani Halina nagle trafiła do szpitala i nie złożyła apelacji, przez co wyrok się uprawomocnił. Trzy dni po wyjściu wysłała wniosek razem z apelacją.', 'tak tak tak tak nie'], ['Pan Zenon zapomniał o terminie, bo oglądał mecz.', 'nie'], ['Pan Leon leżał nieprzytomny i przepadł mu termin apelacji. Od wyjścia ze szpitala minął miesiąc, zanim napisał wniosek.', 'tak tak nie']] },
]
