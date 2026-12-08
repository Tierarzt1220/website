---
title: "Ratgeber für Hunde und Katzen"
description: "Wann braucht mein Tier Hilfe? Informationen zu Erkrankungen, Vorsorge, Eingriffen und möglichen Vergiftungen sowie ein Schokoladenrechner für Tierhalter."
layout: single
classes: wide
permalink: /ratgeber/
canonical_url: https://tierarzt.cc/ratgeber/
search: true
sitemap: true
author_profile: false
ratgeber_gruppen:
  - titel: "Beschwerden und mögliche Notfälle"
    artikel:
      - slug: wann-zum-tierarzt
        titel: "Wann muss mein Tier zum Tierarzt?"
      - slug: giftige-pflanzen-lebensmittel-haushalt
        titel: "Giftige Pflanzen, Lebensmittel und andere Gefahren im Haushalt"
      - slug: theobromin-rechner
        breite: 960
        hoehe: 640
        titel: "Theobromin- und Schokoladenrechner"
      - slug: erbrechen-durchfall
        titel: "Erbrechen und Durchfall bei Hund und Katze"
      - slug: harnwegsprobleme
        titel: "Harnwegsprobleme bei Hund und Katze"
  - titel: "Erkrankungen bei Hund und Katze"
    artikel:
      - slug: fip-bei-katzen
        titel: "FIP bei Katzen – Diagnose und Behandlung in Österreich"
      - slug: nierenerkrankungen
        titel: "Nierenerkrankungen bei Hund und Katze"
      - slug: diabetes-hund-katze
        titel: "Diabetes bei Hund und Katze"
      - slug: arthrose-schmerztherapie
        titel: "Arthrose und Schmerzen bei Hund und Katze"
      - slug: ohrenentzuendung
        titel: "Ohrenentzündung bei Hund und Katze"
      - slug: knoten-haut
        titel: "Knoten und Umfangsvermehrungen bei Hund und Katze"
  - titel: "Vorsorge und Untersuchungen"
    artikel:
      - slug: welpen-kitten
        titel: "Der erste Tierarztbesuch mit Welpen und Kitten"
      - slug: seniorenvorsorge
        titel: "Seniorenvorsorge für Hund und Katze"
      - slug: augenuntersuchung
        titel: "Augenuntersuchung bei Hund und Katze"
      - slug: blutdruckmessung
        titel: "Blutdruckmessung bei Hund und Katze"
      - slug: zahnmedizin
        titel: "Zahnbehandlungen und Dentalröntgen in 1220 Wien"
  - titel: "Vor und nach dem Tierarztbesuch"
    artikel:
      - slug: stressarmer-tierarztbesuch
        titel: "Stressärmer zum Tierarzt mit Hund und Katze"
      - slug: narkose-vorbereitung
        titel: "Narkose bei Hund und Katze: gut vorbereitet"
      - slug: operationsnachsorge
        titel: "Nach der Operation: Pflege und Nachkontrolle"
---

Welche Beschwerden brauchen rasche Hilfe? Wie bereite ich mein Tier auf einen Eingriff vor? Hier finden Sie Informationen für den Alltag mit Ihrem Hund oder Ihrer Katze.

{% for gruppe in page.ratgeber_gruppen %}
## {{ gruppe.titel }}

<ul class="ratgeber-grid">
{% for artikel in gruppe.artikel %}
  <li>
    <a class="ratgeber-card" href="{{ '/' | append: artikel.slug | append: '/' | relative_url }}">
      <img src="{{ '/assets/images/' | append: artikel.slug | append: '.webp' | relative_url }}" alt="" width="{{ artikel.breite | default: 1536 }}" height="{{ artikel.hoehe | default: 1024 }}" loading="{% if gruppe == page.ratgeber_gruppen.first and forloop.first %}eager{% else %}lazy{% endif %}" decoding="async">
      <span>{{ artikel.titel | escape }}</span>
    </a>
  </li>
{% endfor %}
</ul>

{% endfor %}
