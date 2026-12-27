import unittest

from app import app, load_rockets


class MissionPageTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.response = self.client.get('/mission.html')
        self.html = self.response.get_data(as_text=True)

    def test_mission_page_discloses_parody_and_simulated_payments(self):
        self.assertEqual(self.response.status_code, 200)
        self.assertEqual(self.response.mimetype, 'text/html')
        self.assertIn('fictional parody mission simulator', self.html)
        self.assertEqual(self.html.count('data-i18n="parodyNotice"'), 1)
        self.assertIn(
            'Вымышленный пародийный проект, не связанный с реальными аэрокосмическими компаниями. '
            'Настоящие аппараты не продаются, не запускаются и не доставляются; '
            'полёты — симуляция, оплата не проводится.',
            self.html,
        )

    def test_vehicle_indexes_use_the_current_catalog_size(self):
        all_rockets = load_rockets()
        rockets = all_rockets[:len(all_rockets) // 2]
        total = len(rockets)

        for rocket in rockets:
            index = f'<span class="rocket-index">{rocket["id"]:02d} / {total:02d}</span>'
            with self.subTest(rocket_id=rocket['id']):
                self.assertIn(index, self.html)

        self.assertEqual(self.html.count('class="rocket-card"'), total)

    def test_vehicle_selection_prompt_replaces_the_dynamic_count(self):
        self.assertIn(
            'data-i18n="availableVehicles">Choose from 19+ rockets! Pick yours!</p>',
            self.html,
        )
        self.assertNotIn('Available for simulation:', self.html)

    def test_map_and_selection_announce_updates_accessibly(self):
        self.assertIn('aria-describedby="mapHint selectedCoords"', self.html)
        self.assertIn('<output id="selectedCoords" aria-live="polite"', self.html)
        self.assertIn(
            'id="selectedRocketName" class="order-selected-vehicle" '
            'aria-live="polite" aria-atomic="true"',
            self.html,
        )

    def test_landing_ctas_link_to_the_html_mission_route(self):
        response = self.client.get('/')
        self.assertEqual(response.status_code, 200)
        self.assertIn('href="/mission.html"', response.get_data(as_text=True))

    def test_localized_parody_disclaimer_sits_above_footer(self):
        disclaimer_index = self.html.index('class="mission-disclaimer"')
        footer_index = self.html.index('<footer class="spx-footer">')

        self.assertLess(disclaimer_index, footer_index)
        self.assertIn('data-i18n="parodyNotice"', self.html[disclaimer_index:footer_index])
        self.assertIn(
            'Вымышленный пародийный проект, не связанный с реальными аэрокосмическими компаниями.',
            self.html[disclaimer_index:footer_index],
        )

    def test_both_footers_use_compact_labels_instead_of_social_links(self):
        labels = ('MORE WORDS+', 'CAREERS', 'INVESTORS', 'PRIVACY POLICY', 'SUPPLIERS', 'UPDATES')

        for path in ('/', '/mission.html'):
            with self.subTest(path=path):
                response = self.client.get(path)
                html = response.get_data(as_text=True)
                for label in labels:
                    self.assertIn(f'<li>{label}</li>', html)
                for social in ('Twitter', 'YouTube', 'Instagram', 'Flickr', 'LinkedIn'):
                    self.assertNotIn(social, html)
                self.assertIn('css/word_Y.svg', html)
                self.assertNotIn('spx-footer-mark" aria-hidden', html)

    def test_mission_header_has_no_home_or_fleet_navigation_buttons(self):
        self.assertNotIn('<nav class="spx-nav" aria-label="Primary">', self.html)
        self.assertNotIn('spx-nav-link">HOME', self.html)
        self.assertNotIn('href="#delivery" class="spx-nav-link">FLEET', self.html)
        self.assertIn('BACK TO LANDING', self.html)


if __name__ == '__main__':
    unittest.main()
