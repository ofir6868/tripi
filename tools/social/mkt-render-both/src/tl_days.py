"""The clock of "4 ימי חופש, מקבלים 10"."""
import json, os
T = dict(land=[.10, .42, .74, 1.06], six=1.95, row=2.35, phin=3.55, fly=4.05, inn=4.75, pop=5.05, cards=[6.6, 7.05, 7.5, 7.95], days=8.7, tap=11.2, plan=11.6, phout=12.2, runway=12.3, stampin=12.6, stamp=14.3, go=14.6, title=15.4, link=15.9, N=18.0)
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cut_days.json')
if os.path.exists(p): T.update(json.load(open(p)))
