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
        self.assertIn('Fictional parody; not affiliated with real aerospace companies.', self.html)
        self.assertIn('No real vehicles are sold, launched, or delivered', self.html)
        self.assertIn('demo payments are not processed', self.html)

    def test_vehicle_indexes_use_the_current_catalog_size(self):
        all_rockets = load_rockets()
        rockets = all_rockets[:len(all_rockets) // 2]
        total = len(rockets)

        for rocket in rockets:
            index = f'<span class="rocket-index">{rocket["id"]:02d} / {total:02d}</span>'
            with self.subTest(rocket_id=rocket['id']):
                self.assertIn(index, self.html)

        self.assertEqual(self.html.count('class="rocket-card"'), total)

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


if __name__ == '__main__':
    unittest.main()
