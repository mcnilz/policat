<?php

class DownloadFile extends BaseDownloadFile {
  public static function register(Download $download) {
    $db = Doctrine_Manager::connection()->getDbh();
    $db->prepare('INSERT INTO download_file (id, filename, expires_at) VALUES (?, ?, ?)')
      ->execute([$download->getId(), $download->getFilename(), $download->expiresAt()]);
  }

  public static function revoke($signingId) {
    $db = Doctrine_Manager::connection()->getDbh();
    $query = $db->prepare('SELECT download_file_id FROM download_participation
      WHERE signing_id = ? ORDER BY download_file_id FOR UPDATE');
    $query->execute([$signingId]);
    foreach ($query->fetchAll(PDO::FETCH_COLUMN) as $id) {
      self::removeFile($db, $id);
    }
  }

  public static function expire($now, $limit) {
    $con = Doctrine_Manager::connection();
    $ids = $con->fetchColumn("SELECT id FROM download_file WHERE expires_at <= ? ORDER BY expires_at, id LIMIT $limit", [$now]);
    foreach ($ids as $id) {
      $con->beginTransaction();
      try {
        self::removeFile($con->getDbh(), $id);
        $con->commit();
      } catch (Throwable $e) {
        $con->rollback();
        throw $e;
      }
    }
  }

  private static function removeFile(PDO $db, $id) {
    $query = $db->prepare('SELECT filename FROM download_file WHERE id = ? FOR UPDATE');
    $query->execute([$id]);
    $filename = $query->fetchColumn();
    if (!$filename) {
      return;
    }
    // Preserve the download row and increment assignments. Discard stored search terms.
    $db->prepare('UPDATE download SET filter = NULL WHERE id = ?')->execute([$id]);
    $path = Download::buildFilepath($filename);
    if (!is_readable(dirname($path)) || !is_executable(dirname($path)) || (file_exists($path) && !@unlink($path))) {
      // Deny retrieval even if storage is unavailable. Retry cleanup next pass.
      $db->prepare('UPDATE download_file SET expires_at = 0 WHERE id = ?')->execute([$id]);
      return;
    }
    $db->prepare('DELETE FROM download_file WHERE id = ?')->execute([$id]);
  }
}
