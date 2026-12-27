<!doctype html>
<html lang="<?php echo htmlspecialchars($lang, ENT_QUOTES, 'UTF-8') ?>">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?php echo htmlspecialchars($purposeLabel, ENT_QUOTES, 'UTF-8') ?></title>
</head>
<body>
  <main>
    <h1><?php echo htmlspecialchars($actionTitle, ENT_QUOTES, 'UTF-8') ?></h1>
    <form method="post">
      <input type="hidden" name="approval" value="<?php echo $approval ?>">
      <button type="submit"><?php echo htmlspecialchars($purposeLabel, ENT_QUOTES, 'UTF-8') ?></button>
    </form>
  </main>
</body>
</html>
