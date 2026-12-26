import unittest
from unittest.mock import Mock
from pathlib import Path
from chess.engine import Cp, Mate, PovScore
import chess
from alpmate import classify, review_move, load_game


class TestReview(unittest.TestCase):
    def test_black(self):
        board = chess.Board()
        board.push_san("e4")
        engine = Mock()
        engine.analyse.side_effect = [
            dict(score=PovScore(Cp(-30), chess.WHITE), pv=[board.parse_san("e5")]),
            dict(score=PovScore(Cp(190), chess.WHITE), pv=[board.parse_san("f6")])]
        row = review_move(engine, board, board.parse_san("f6"), 10)
        self.assertEqual(row["loss_cp"], 220)
        self.assertEqual(row["turn"], "1...")

    def test_missed(self):
        self.assertEqual(classify(Mate(2), Cp(10), False), ("Matı kaçırdı", None))

    def test_allowed(self):
        self.assertEqual(classify(Cp(-50), Mate(-1), False), ("Mata izin verdi", None))

    def test_demo(self):
        self.assertTrue(load_game(Path("demo.pgn"), 1).end().board().is_checkmate())

    def test_missing(self):
        with self.assertRaises(ValueError):
            load_game(Path("demo.pgn"), 2)
