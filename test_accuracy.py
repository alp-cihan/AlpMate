from unittest import TestCase
from accuracy import accuracy

class AccuracyTests(TestCase):
    def test_equal(self):
        self.assertEqual(accuracy('+120', '+120'), 100)
        self.assertEqual(accuracy('-20', '+15'), 100)

    def test_context(self):
        self.assertLess(accuracy('+0','-100'), accuracy('+900','+800'))

    def test_forced(self):
        self.assertEqual(accuracy('#+1','#+5'),100)
        self.assertEqual(accuracy('#-2','#-1'),100)
        self.assertLess(accuracy('+0','#-1'),10)
        self.assertLess(accuracy('#+3','+0'),10)
