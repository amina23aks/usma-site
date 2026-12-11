-- Install only: does not delete, import or publish any player.
-- The runtime receives EXECUTE on this narrowly restricted function, never DELETE
-- on players. Fully qualified objects and a fixed search path prevent hijacking.
CREATE FUNCTION public.delete_unused_player_archive(candidate_id uuid, candidate_version timestamptz)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  WITH removed AS (
    DELETE FROM public.players AS p
    USING (VALUES
      (40804, 'HADID Mohamed Idir', 'GOALKEEPER', 'Gardien de but', 16, 'Algérie'),
      (41104, 'SIFOUR ABDELMOUMENE', 'GOALKEEPER', 'Gardien de but', 1, 'Algérie'),
      (40921, 'BENBOT Oussama', 'GOALKEEPER', 'Gardien de but', 30, 'Algérie'),
      (213215, 'BAYOUD ISSAM YASSER', 'DEFENDER', 'Défenseur', 21, 'Algérie'),
      (40290, 'LOUCIF Haithem', 'DEFENDER', 'Défenseur', 12, 'Algérie'),
      (41177, 'ABADA Achref', 'DEFENDER', 'Défenseur', 28, 'Algérie'),
      (68884, 'KOURDI WALID', 'DEFENDER', 'Défenseur', 2, 'Algérie'),
      (40983, 'RADOUANI Saadi', 'DEFENDER', 'Défenseur', 19, 'Algérie'),
      (52077, 'MAHROUZ RAYANE ABDELMADJID', 'DEFENDER', 'Défenseur', 20, 'Algérie'),
      (504446, 'CHE MALONE FONDOH JUNIOR', 'DEFENDER', 'Défenseur', 4, 'Cameroun'),
      (377676, 'AZZI. IMAD EDDINE', 'DEFENDER', 'Défenseur', 5, 'Algérie'),
      (377459, 'CHETI ILYES', 'DEFENDER', 'Défenseur', 23, 'Algérie'),
      (41196, 'BENGUIT Abderaouf', 'MIDFIELDER', 'Milieu-Offensif', 8, 'Algérie'),
      (377498, 'BENSAADALLAH DHIRAR', 'MIDFIELDER', 'Milieu-Offensif', 10, 'Algérie'),
      (104658, 'LIMANE ALA EDDINE', 'MIDFIELDER', 'Milieu-Défensif', 18, 'Algérie'),
      (69010, 'BOUZIANI SALAH EDDINE', 'MIDFIELDER', 'Milieu-Défensif', 14, 'Algérie'),
      (40928, 'DRAOUI ZAKARIA', 'MIDFIELDER', 'Milieu-Défensif', 6, 'Algérie'),
      (507223, 'TENDENG ETANE JUNIOR AIME', 'MIDFIELDER', 'Milieu-Offensif', 17, 'Sénégal'),
      (618358, 'BOULAYA FARID', 'MIDFIELDER', 'Milieu-Offensif', 9, 'Algérie'),
      (70399, 'BACHIRI CHAKIB ABDELRAOUF', 'MIDFIELDER', 'Milieu-Offensif', 3, 'Algérie'),
      (41121, 'GUENAOUI Ghiles', 'FORWARD', 'Attaquant', 26, 'Algérie'),
      (42567, 'GHERBI MOHAMED AMINE', 'FORWARD', 'Attaquant', 22, 'Algérie'),
      (41117, 'KHALDI AHMED', 'FORWARD', 'Attaquant', 7, 'Algérie'),
      (377487, 'GHACHA HOUSSAM EDDINE', 'FORWARD', 'Attaquant', 27, 'Algérie'),
      (42252, 'RAMDAOUI MOHAMMED EL AMINE', 'FORWARD', 'Attaquant', 15, 'Algérie'),
      (377559, 'LIKONZA ADANGO GLODY', 'FORWARD', 'Attaquant', 11, 'Congo-Kinshasa'),
      (64817, 'BOUDERBALA MOHAMED', 'FORWARD', 'Attaquant', 24, 'Algérie'),
      (601551, 'KAMAGATE DRAMANE', 'FORWARD', 'Attaquant', 29, 'Côte d''Ivoire')
    ) AS source(source_id, name, position, role, shirt_number, nationality)
    WHERE p.id = candidate_id AND p.updated_at = candidate_version
      AND p.status = 'ARCHIVED'
      AND p.source_key = 'lfp:' || source.source_id::text
      AND p.source_url = 'https://www.lfp.dz/fr/player/' || source.source_id::text
      AND p.name = source.name AND p.position::text = source.position
      AND p.role = source.role AND p.shirt_number IS NOT DISTINCT FROM source.shirt_number
      AND p.nationality = source.nationality AND p.season = '2026/2027'
      AND p.biography = '' AND p.photo_asset_id IS NULL
    RETURNING p.id
  ) SELECT EXISTS (SELECT 1 FROM removed);
$function$;
REVOKE ALL ON FUNCTION public.delete_unused_player_archive(uuid, timestamptz) FROM PUBLIC;
