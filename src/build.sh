#!/bin/sh
cd "$(dirname "$0")" && cat a_head.html b_core.js c_world.js d_ents.js e_game.js f_tail.html > ../index.html && echo built
