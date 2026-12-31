# JOIN12+

Players swipe rows and columns to join tiles of the same color and score points.

## Language

**Demo**

A guided game that shows how to swipe, build **Joined groups**, score points, and reach **Game over**. It leaves the player's game and best score unchanged.

**Game over**

The end of a game when every cell remains occupied after all scoring **Joined groups** have cleared.

**Incoming tile**

The new tile that slides into the selected row or column from the edge opposite the swipe direction. Its color and symbol stay hidden until the player commits the swipe.

**Joined group**

A set of same-color tiles connected through shared edges.

**Group size badge**

A number showing how many tiles belong to one **Joined group** of 7 or more tiles. During a **Swipe preview**, the badge also shows groups that would score.

**Swipe preview**

A view of how the visible tiles would be grouped if the player completed the swipe. The **Incoming tile** stays hidden and does not count toward any group in the preview.

**Minimum group size**

The fewest tiles a **Joined group** must contain to score and be cleared from the grid.

**Score hit**

A swipe that scores points by clearing one or more **Joined groups**. Each scoring swipe counts once.

**Difficulty level**

A stage that determines how tile counts on the grid influence the colors of new tiles. Early levels favor colors with more tiles, the middle level gives every color equal odds, and late levels favor colors with fewer tiles. The game advances after a set number of **Score hits**, up to the configured number of increases.
